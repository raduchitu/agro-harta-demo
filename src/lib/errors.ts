/** Thrown by stubs. The story id says who implements it. */
export class NotImplementedError extends Error {
  constructor(storyId: string) {
    super(`Not implemented yet: story ${storyId}`);
    this.name = 'NotImplementedError';
  }
}
