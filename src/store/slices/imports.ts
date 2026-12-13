import { NotImplementedError } from '@/lib/errors';
import type { ImportsSlice, SliceCreator } from '../types';

/* v8 ignore start -- stub: remove this pair with the story that implements the file. */
export const createImportsSlice: SliceCreator<ImportsSlice> = () => ({
  // TODO(4.4): require 'shp.import' and ownership of the RO identifier. Handle a full browser
  // quota (AD-10).
  confirmImport: () => {
    throw new NotImplementedError('4.4');
  },
});
/* v8 ignore stop */
