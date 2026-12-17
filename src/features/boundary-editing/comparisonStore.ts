/** What the toolbar, the comparison layers and the geometry tab share. Never stored in the browser. */
import type { Polygon } from 'geojson';
import { create } from 'zustand';
import type { EditSession, MapAdapter } from '@/map';

export interface OpenEdit {
  session: EditSession;
  /** The map of the session. A map created again, after Google failed, has no session. */
  adapter: MapAdapter;
  /** The first draft. Not the stored boundary, because the session rounds the coordinates. */
  start: Polygon;
  draft: Polygon;
}

interface ComparisonState {
  /** The edit of the selected parcel, which cannot change while the edit is open. */
  openEdit: OpenEdit | null;
  /** The position of the switch. The comparison is also on while an edit is open. */
  switchedOn: boolean;
}

export const NO_COMPARISON: ComparisonState = { openEdit: null, switchedOn: false };

export const useComparisonStore = create<ComparisonState>()(() => NO_COMPARISON);
