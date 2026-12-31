import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";



/**
 * @description
 * Tell what the row of a color is known by on the page, for its page to open beside it
 *
 * @param palette - The id of the palette
 * @param color - The id of the color
 * @returns The id of the element
 */
export function toEntryId(palette: string, color: string): string {
  return `palette-${palette}-${color}`;
}

/**
 * @description
 * Tell what the row of a palette is known by on the page, for the keys to go to it
 *
 * @param palette - The id of the palette
 * @returns The id of the button that opens and closes it
 */
export function toPaletteId(palette: string): string {
  return `palette-${palette}`;
}

/**
 * @description
 * Tell what has the keys in the list once a color is gone from it: the color after it, or the one before the last, and the palette itself where it was the only one
 *
 * @param palette - The palette, with the color in it
 * @param color - The id of the color
 * @returns The id of the element
 */
export function findEntryAfter(palette: IPalette, color: string): string {
  const index = palette.colors.findIndex(({ id }) => id === color);
  const next = palette.colors[index + 1] ?? palette.colors[index - 1];

  return next === undefined ? toPaletteId(palette.id) : toEntryId(palette.id, next.id);
}

/**
 * @description
 * Tell what has the keys in the list once a palette is gone from it: the one after it, or the one before the last
 *
 * @param palettes - The palettes, with that one among them
 * @param id - The id of the palette
 * @returns The id of the element, or null where it was the only one
 */
export function findPaletteAfter(palettes: ReadonlyArray<Pick<IPalette, "id">>, id: string): TNullable<string> {
  const index = palettes.findIndex(palette => palette.id === id);
  const next = palettes[index + 1] ?? palettes[index - 1];

  return next === undefined ? null : toPaletteId(next.id);
}
