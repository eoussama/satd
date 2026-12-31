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

/**
 * @description
 * Make an id for a new prefab. It stands in the text of every document that has a copy of it, so it is a short one: 12 hexadecimal digits drawn at random,
 * of which a person would have to share millions for two to be the same.
 *
 * @returns The id
 */
export function createPrefabId(): string {
  return createId().slice(0, 12);
}

/**
 * @description
 * Make an id for a new palette. Everything that follows a color of it says it, so it is as short as that of a prefab, and as good as never that of another one.
 *
 * @returns The id
 */
export function createPaletteId(): string {
  return createId().slice(0, 12);
}
