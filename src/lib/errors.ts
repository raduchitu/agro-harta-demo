/** Thrown by stubs. The story id says who implements it. */
export class NotImplementedError extends Error {
  constructor(storyId: string) {
    super(`Not implemented yet: story ${storyId}`);
    this.name = 'NotImplementedError';
  }
}

export type RefusalReason =
  | 'storageFull'
  | 'duplicate'
  | 'lastAdministrator'
  | 'invalidRoCode'
  | 'secondRoCode'
  | 'usedRoCode';

/** Thrown by a store action that changed nothing. The form shows a message for the reason. */
export class RefusedError extends Error {
  readonly reason: RefusalReason;

  constructor(reason: RefusalReason) {
    super(`Refused: ${reason}`);
    this.name = 'RefusedError';
    this.reason = reason;
  }
}
