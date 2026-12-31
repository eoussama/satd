import type { INamedColor, IPalette, ITextDraw } from "@satd/model";

import { createDocument, createTextDraw } from "@satd/model";
import { useDocumentStore } from "../state/document.state.ts";
import { usePaletteStore } from "../state/palette.state.ts";



/**
 * @description
 * Make a palette of the tests, whose colors have the ids their names give
 *
 * @param id - The id of the palette
 * @param colors - Its colors, by their names
 * @param name - What it is called, its id unless given
 * @returns The palette, which nobody knows of yet
 */
export function makePalette(id: string, colors: Readonly<Record<string, number>>, name: string = id): IPalette {
  return { id, name, colors: Object.entries(colors).map(([color, value]) => ({ id: color, name: color, color: value })) };
}

/**
 * @description
 * A palette of the tests
 */
export const SHOP: IPalette = makePalette("shop", { gold: 0xF2C14EFF, ink: 0x10141FFF }, "Los Santos");

/**
 * @description
 * Give the palette of the tests another gold
 *
 * @param color - The color
 * @returns The palette
 */
export function regild(color: number): IPalette {
  return { ...SHOP, colors: SHOP.colors.map(entry => entry.id === "gold" ? { ...entry, color } : entry) };
}

/**
 * @description
 * Follow a color of the palette of the tests
 *
 * @param color - The id of the color
 * @param alpha - The alpha of its own, none unless given
 * @returns What is followed
 */
export function follow(color: string, alpha?: number): INamedColor {
  return { palette: SHOP.id, color, ...alpha === undefined ? null : { alpha } };
}

/**
 * @description
 * What a TextDraw is made with whose text is gold
 */
export const GILDED: Pick<ITextDraw, "color" | "named"> = { color: 0xF2C14EFF, named: { color: follow("gold") } };

/**
 * @description
 * Have the browser keep some palettes
 *
 * @param palettes - The palettes
 */
export function keepPalettes(...palettes: ReadonlyArray<IPalette>): void {
  palettes.forEach(palette => usePaletteStore.getState().put(palette.id, palette));
}

/**
 * @description
 * Open a document with palettes, which the browser keeps too
 *
 * @param textdraws - What each TextDraw has that a new one does not. Its id is its name.
 * @param palettes - The palettes, that of the tests unless given
 */
export function openPainted(textdraws: ReadonlyArray<Partial<ITextDraw> & Pick<ITextDraw, "id">>, palettes: ReadonlyArray<IPalette> = [SHOP]): void {
  keepPalettes(...palettes);
  useDocumentStore.getState().open(createDocument({ name: "Weapon shop", textdraws: textdraws.map(textdraw => createTextDraw({ name: textdraw.id, ...textdraw })), palettes }));
}
