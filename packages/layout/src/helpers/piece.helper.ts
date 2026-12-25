import type { TFontSheet } from "@satd/fonts";

import type { IGlyphRun, ILaidTextDraw, ITextPiece, TPrintSheet } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";

import { GLYPH_RUN } from "../consts/index.ts";
import { ELayoutKind } from "../enums/index.ts";
import { findEmptied, placeGlyphs } from "./place.helper.ts";



/**
 * @description
 * Check if what a print is cut from is one of the two font sheets, which every glyph of a display list comes from
 *
 * @param sheet - What the print is cut from
 * @returns True if it is a font sheet, false if it is the font of a text the game has no sheet for
 */
export function isFontSheet(sheet: TPrintSheet): sheet is TFontSheet {
  return sheet === EFontSheet.FONT1 || sheet === EFontSheet.FONT2;
}

/**
 * @description
 * Cut the prints of a text where the game empties its font buffer, and tell the glyphs of each piece in one run.
 * A piece that has the glyphs a piece of the text had before, where they were, has the run of that one.
 *
 * @param laid - The text, as it was laid out
 * @param before - The pieces of the same text for another font buffer, or none
 * @returns The pieces, in the order the game writes them
 */
export function cutPieces(laid: ILaidTextDraw, before: ReadonlyArray<ITextPiece> = []): Array<ITextPiece> {
  const { layout, place, textdraw } = laid;
  const pieces: Array<ITextPiece> = [];

  if (isNil(place) || layout?.kind !== ELayoutKind.TEXT) {
    return pieces;
  }

  const { sheet, lines } = layout;
  const emptied = findEmptied(place, lines);
  const placed = placeGlyphs(place);

  const toRun = (from: number, to: number): IGlyphRun | null => {
    const first = placed?.glyphs.ends[from - 1] ?? 0;
    const count = (placed?.glyphs.ends[to - 1] ?? 0) - first;

    if (isNil(placed) || count === 0 || !isFontSheet(sheet)) {
      return null;
    }

    const known = before.find(({ run }) => run?.first === first && run.count === count && run.places === placed.places)?.run;

    return known ?? { kind: GLYPH_RUN, textdrawId: textdraw.id, sheet, first, count, places: placed.places, textures: placed.glyphs.textures, colors: placed.glyphs.colors };
  };

  for (let from = 0, to = 0; from < emptied.length; from = to) {
    to = emptied.indexOf(true, from + 1);
    to = to === -1 ? emptied.length : to;
    pieces.push({ emptiesBuffer: emptied[from] === true, from, to, run: toRun(from, to) });
  }

  return pieces;
}
