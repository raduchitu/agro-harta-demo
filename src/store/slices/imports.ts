import { AccessDeniedError, canAccessOwner } from '@/auth/permissions';
import type { Crop, DemoData, Parcel, ShpImport } from '@/domain/types';
import { RefusedError } from '@/lib/errors';
import { newId } from '@/lib/ids';
import { requirePermission } from '../guards';
import type { ImportsSlice, SliceCreator } from '../types';

export const createImportsSlice: SliceCreator<ImportsSlice> = (set, get) => ({
  confirmImport: ({ roIdentifierId, fileName, crsSource, warnings, parcels: sent }) => {
    const state = get();
    const user = requirePermission(state, 'shp.import');
    const ro = state.data.roIdentifiers.find(({ id }) => id === roIdentifierId);
    // An unknown id and a foreign one give the same error, so ids cannot be probed.
    if (!ro || !canAccessOwner(user, ro.owner)) throw new AccessDeniedError('shp.import');

    const imported: ShpImport = {
      id: newId('import'),
      roIdentifierId,
      fileName,
      importedAt: new Date().toISOString(),
      importedByUserId: user.id,
      crsSource,
      warnings,
    };
    const parcels: Parcel[] = [];
    const crops: Crop[] = [];
    for (const { number, geometry, attributes, county, locality, crop } of sent) {
      const parcelId = newId('parcel');
      parcels.push({
        id: parcelId,
        number,
        roIdentifierId,
        importId: imported.id,
        county,
        locality,
        geometryOriginal: geometry,
        geometryModified: null,
        originalAttributes: attributes,
      });
      if (crop) crops.push({ ...crop, id: newId('crop'), parcelId, kind: 'main', notes: '' });
    }
    const data: DemoData = {
      ...state.data,
      imports: [...state.data.imports, imported],
      parcels: [...state.data.parcels, ...parcels],
      crops: [...state.data.crops, ...crops],
    };
    try {
      set({ data });
    } catch (error) {
      // The memory changed before the browser refused the data, so both get the earlier data back.
      try {
        set({ data: state.data });
      } catch {
        // The earlier data may not fit either, when an earlier save was refused but stayed in
        // memory. The memory is already correct here and the browser kept its old text, so only
        // the first error counts.
      }
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new RefusedError('storageFull');
      }
      throw error;
    }
    return imported.id;
  },
});
