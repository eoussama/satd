import type { TNullable } from "@eoussama/core";
import type { TFont } from "@satd/model";

import type { IFontSource } from "../types/index.ts";

import { FONT_SOURCES } from "../consts/index.ts";



/**
 * @description
 * Find where a font takes its glyphs from.
 * A sprite and a model preview draw a picture in place of text, and have none:
 * the game has two sheets and two tables, and reads the memory after them for any other font.
 * The font is looked up among the four that have a source, so a number that is no font has none either.
 *
 * @param font - The font to look up
 * @returns The sheet, the table and the way of the font, or null if it is not one that draws text
 */
export function getFontSource(font: TFont): TNullable<IFontSource> {
  const sources: Readonly<Partial<Record<TFont, IFontSource>>> = FONT_SOURCES;

  return sources[font] ?? null;
}
