import type { TNullable } from "@eoussama/core";
import type { TFontSheet } from "@satd/fonts";

import type { IGlyphRun, ILaidTextDraw, ITextPiece, TPrintSheet } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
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
 * Cut the prints of a text where the game empties its font buffer, and count the glyphs of each piece
 *
 * @param laid - The text, as it was laid out
 * @returns The pieces, in the order the game writes them
 */
export function cutPieces(laid: ILaidTextDraw): Array<ITextPiece> {
  const { layout, place } = laid;
  const pieces: Array<ITextPiece> = [];

  if (isNil(place) || layout?.kind !== ELayoutKind.TEXT) {
    return pieces;
  }

  const emptied = findEmptied(place, layout.lines);
  const ends = placeGlyphs(place)?.glyphs.ends ?? [];

  for (let from = 0, to = 0; from < emptied.length; from = to) {
    to = emptied.indexOf(true, from + 1);
    to = to === -1 ? emptied.length : to;

    const first = ends[from - 1] ?? 0;

    pieces.push({ emptiesBuffer: emptied[from] === true, from, to, first, count: (ends[to - 1] ?? 0) - first });
  }

  return pieces;
}

/**
 * @description
 * Tell some glyphs of a text that follow one another in one run. The same glyphs are the same run for as long as the text
 * stands where it does, whatever font buffer it finds there.
 *
 * @param laid - The text, as it was laid out
 * @param first - Which of its glyphs is the first, counted from 0
 * @param count - How many glyphs they are
 * @returns The run, or null when they are none, and for a text that is printed line by line
 */
export function toGlyphRun(laid: ILaidTextDraw, first: number, count: number): TNullable<IGlyphRun> {
  const { layout, place, textdraw } = laid;
  const placed = isNil(place) ? null : placeGlyphs(place);

  if (isNil(placed) || layout?.kind !== ELayoutKind.TEXT || !isFontSheet(layout.sheet) || count === 0) {
    return null;
  }

  const { places, glyphs: { textures, colors }, runs } = placed;
  const known = runs.find(run => run.first === first && run.count === count);

  if (isDefined(known)) {
    return known;
  }

  const run: IGlyphRun = { kind: GLYPH_RUN, textdrawId: textdraw.id, sheet: layout.sheet, first, count, places, textures, colors };

  runs.push(run);

  return run;
}
