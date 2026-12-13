/** Creates a unique id with a readable type prefix, for example `crop-3f2a...`. */
export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}
