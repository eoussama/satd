/*
 * How the parts of a prefab, or of something ready-made, are written that were taken out of it: their ids in one text.
 */

/**
 * @description
 * What parts the ids in one text
 */
const SEPARATOR = ", ";

/**
 * @description
 * What stands for a part whose id is an empty text
 */
const EMPTY = "\\0";

/**
 * @description
 * Write the ids of some parts in one text. A comma and a backslash in an id have a backslash before them.
 *
 * @param parts - The ids
 * @returns The text
 */
export function formatSheetParts(parts: ReadonlyArray<string>): string {
  return parts.map(part => part === "" ? EMPTY : part.replace(/[\\,]/g, "\\$&")).join(SEPARATOR);
}

/**
 * @description
 * Read the ids of some parts
 *
 * @param text - The text
 * @returns The ids, each once
 */
export function parseSheetParts(text: string): Array<string> {
  const parts = Array.from(text.matchAll(/(?:\\.|[^\\,])+/gs), ([part]) => part.trim()).filter(part => part !== "");

  return [...new Set(parts.map(part => part === EMPTY ? "" : part.replace(/\\(.)/gs, "$1")))];
}
