import type { IDocument, IPalette } from "@satd/model";

import type { IListedPalette } from "../types/palette.type.ts";

import { isSamePalette } from "@satd/model";
import { EPaletteStanding } from "../enums/palette-standing.enum.ts";



/**
 * @description
 * List the palettes there are for a project: its own first, as it has them, then the others of the browser, each once
 *
 * @param document - The document of the project
 * @param shared - The palettes of the browser
 * @returns Each, with how it stands to those of the browser
 */
export function listPalettes(document: Pick<IDocument, "palettes">, shared: ReadonlyArray<IPalette>): ReadonlyArray<IListedPalette> {
  const own = document.palettes.map((palette): IListedPalette => {
    const known = shared.find(({ id }) => id === palette.id);

    return { palette, standing: known === undefined ? EPaletteStanding.ALONE : isSamePalette(known, palette) ? EPaletteStanding.SHARED : EPaletteStanding.OTHER, isUsed: true };
  });
  const others = shared.filter(({ id }) => document.palettes.every(palette => palette.id !== id));

  return [...own, ...others.map((palette): IListedPalette => ({ palette, standing: EPaletteStanding.SHARED, isUsed: false }))];
}
