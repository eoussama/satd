/**
 * @description
 * Tell whether the editor runs from the right to the left, as it does in Arabic and Persian: what stands first is at the right then.
 * The canvas, code and numbers run as they do everywhere.
 *
 * @returns True if it does, false otherwise
 */
export function isMirrored(): boolean {
  return document.documentElement.dir === "rtl";
}

/**
 * @description
 * Tell which way something goes on the page, for what is counted from where a line starts
 *
 * @returns 1 where that is the left, -1 where it is the right
 */
export function getWay(): 1 | -1 {
  return isMirrored() ? -1 : 1;
}

/**
 * @description
 * Read an arrow key as the way it goes through what stands in a line: the one to the left goes on to the next where a line starts at the right
 *
 * @param key - The key
 * @returns The key that does the same where a line starts at the left. Any other key is itself.
 */
export function toReadingKey(key: string): string {
  const other = key === "ArrowLeft" ? "ArrowRight" : key === "ArrowRight" ? "ArrowLeft" : key;

  return isMirrored() ? other : key;
}
