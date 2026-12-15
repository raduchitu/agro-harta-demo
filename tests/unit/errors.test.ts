import { expect, it } from 'vitest';
import { RefusedError, type RefusalReason } from '@/lib/errors';

it.each<RefusalReason>(['storageFull', 'duplicate', 'lastAdministrator'])(
  'a refused action tells the reason %s',
  (reason) => {
    const error: unknown = new RefusedError(reason);
    expect(error).toBeInstanceOf(Error);
    expect(error instanceof RefusedError && error.reason).toBe(reason);
  },
);
