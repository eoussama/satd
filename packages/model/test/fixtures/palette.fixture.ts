import type { IDocument } from "../../src/types/document.type.ts";
import type { INamedColor, IPalette } from "../../src/types/palette.type.ts";
import type { TTextDrawInit } from "../../src/types/textdraw.type.ts";

import { createDocument } from "../../src/helpers/document.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";



/**
 * @description
 * Make a palette, whose colors have the ids their names give
 *
 * @param id - The id of the palette, which is its name as well
 * @param colors - Its colors, by their names
 * @returns The palette
 */
export function toPalette(id: string, colors: Readonly<Record<string, number>>): IPalette {
  return { id, name: id, colors: Object.entries(colors).map(([name, color]) => ({ id: name, name, color })) };
}

/**
 * @description
 * A palette of the tests
 */
export const SHOP: IPalette = toPalette("shop", { gold: 0xF2C14EFF, ink: 0x10141FFF });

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
 * Make a document of TextDraws and palettes
 *
 * @param palettes - The palettes
 * @param inits - What each TextDraw is made with, whose id is its name as well
 * @returns The document
 */
export function paint(palettes: ReadonlyArray<IPalette>, ...inits: ReadonlyArray<Omit<TTextDrawInit, "name">>): IDocument {
  return createDocument({ name: "Shop", textdraws: inits.map(init => createTextDraw({ ...init, name: init.id })), palettes });
}

/**
 * @description
 * Change one TextDraw of a document and nothing else
 *
 * @param document - The document
 * @param id - The id of the TextDraw
 * @param change - What is other about it
 * @returns The document
 */
export function edit(document: IDocument, id: string, change: Partial<IDocument["textdraws"][number]>): IDocument {
  return { ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, ...change } : textdraw) };
}
