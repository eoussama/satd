/**
 * @description
 * Make an id for something new, such as a TextDraw: 32 hexadecimal digits drawn at random,
 * which is as good as never the id of anything else.
 * It asks the browser for random bytes rather than for a UUID, which a page served over plain HTTP is not given.
 *
 * @returns The id
 */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}
