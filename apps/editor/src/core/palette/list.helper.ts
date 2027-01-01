import type { IDocument, IPalette } from "@satd/model";

import type { IListedPalette } from "../types/palette.type.ts";

import { isSamePalette } from "@satd/model";
import { EPaletteStanding } from "../enums/palette-standing.enum.ts";



/**
 * @description
 * List the palettes there are for a project: its own first, as it has them, then the others of the browser, each once.
 * One that is typed in is as in the browser, which hears of it in a moment, unless something else became of it there meanwhile.
 *
 * @param document - The document of the project
 * @param shared - The palettes of the browser
 * @param typed - Those that are being typed in the text and that it is yet to hear of, as it had them before that. None are unless given.
 * @returns Each, with how it stands to those of the browser
 */
export function listPalettes(document: Pick<IDocument, "palettes">, shared: ReadonlyArray<IPalette>, typed: ReadonlyMap<string, IPalette> = new Map()): ReadonlyArray<IListedPalette> {
  const own = document.palettes.map((palette): IListedPalette => {
    const known = shared.find(({ id }) => id === palette.id);
    const isShared = known !== undefined && [palette, typed.get(palette.id)].some(other => isSamePalette(other, known));

    return { palette, standing: known === undefined ? EPaletteStanding.ALONE : isShared ? EPaletteStanding.SHARED : EPaletteStanding.OTHER, isUsed: true };
  });
  const others = shared.filter(({ id }) => document.palettes.every(palette => palette.id !== id));

  return [...own, ...others.map((palette): IListedPalette => ({ palette, standing: EPaletteStanding.SHARED, isUsed: false }))];
}
