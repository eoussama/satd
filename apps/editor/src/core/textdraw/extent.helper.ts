import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextLayout } from "@satd/layout";
import type { TFont } from "@satd/model";
import type { IRect } from "@satd/viewport";

import { EPrintKind } from "@satd/layout";
import { getGlyphShare } from "./letters.helper.ts";



/**
 * @description
 * The rectangle around some others, by its four edges, as it is worked out. It is written over with each rectangle that is added:
 * a screen has tens of thousands of letters, and a drag has all of them measured with every move.
 */
export interface ISpan {

  /**
   * @description
   * The left edge, and Infinity while nothing was added
   */
  left: number;

  /**
   * @description
   * The top edge
   */
  top: number;

  /**
   * @description
   * The right edge
   */
  right: number;

  /**
   * @description
   * The bottom edge
   */
  bottom: number;
}

/**
 * @description
 * What a text takes on a screen, by what is drawn of it
 */
export interface ITextExtent {

  /**
   * @description
   * The rectangle around its box, its letters with their shadow or outline, and its buttons, in world units.
   * It is null when the game draws nothing of it.
   */
  readonly bounds: TNullable<IRect>;

  /**
   * @description
   * The rectangle around the letters and the buttons of each line, without their shadow or outline, from the top line down.
   * It is null for a line the game draws nothing of.
   */
  readonly lines: ReadonlyArray<TNullable<IRect>>;
}

/**
 * @description
 * What each text was found to take, kept for as long as its layout is.
 * It is asked for with every move of the pointer, and going through every glyph of a document each time would show.
 */
const extents = new WeakMap<ITextLayout, ITextExtent>();

/**
 * @description
 * Make a span with nothing in it yet
 *
 * @returns The span
 */
export function createSpan(): ISpan {
  return { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
}

/**
 * @description
 * Add a rectangle to a span, whichever way the rectangle is turned
 *
 * @param span - The span, which is written over
 * @param left - The left edge of the rectangle
 * @param top - Its top edge
 * @param right - Its right edge
 * @param bottom - Its bottom edge
 */
export function growSpan(span: ISpan, left: number, top: number, right: number, bottom: number): void {
  span.left = Math.min(span.left, left, right);
  span.top = Math.min(span.top, top, bottom);
  span.right = Math.max(span.right, left, right);
  span.bottom = Math.max(span.bottom, top, bottom);
}

/**
 * @description
 * Tell the rectangle of a span
 *
 * @param span - The span
 * @returns The rectangle, in the units of what was added, or null when nothing was
 */
export function toSpanRect(span: ISpan): TNullable<IRect> {
  const { left, top, right, bottom } = span;

  return left === Infinity ? null : { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * @description
 * Take note of what a text takes on a screen, where whoever laid it out knows already
 *
 * @param layout - The layout of the text
 * @param extent - What it takes
 */
export function noteTextExtent(layout: ITextLayout, extent: ITextExtent): void {
  extents.set(layout, extent);
}

/**
 * @description
 * Tell what a text takes on a screen, all of it and line by line.
 * A letter counts as wide as it is, and not as wide as the cell it is cut from. Letters with no width, which scripts write
 * a box alone with, reach past the box and show nothing: they count only where there is nothing else.
 *
 * @param layout - Where the game puts the text
 * @param font - The font of the text
 * @param data - The widths of the glyphs it was laid out with
 * @returns What the text takes
 */
export function getTextExtent(layout: ITextLayout, font: TFont, data: IFontData): ITextExtent {
  const known = extents.get(layout);

  if (known !== undefined) {
    return known;
  }

  const lines: Array<TNullable<IRect>> = [];
  const shown = createSpan();
  const flat = createSpan();

  if (layout.box !== null) {
    const { left, top, right, bottom } = layout.box.rectangle;

    growSpan(shown, left, top, right, bottom);
  }

  for (const print of layout.prints) {
    const line = createSpan();

    const add = (left: number, top: number, right: number, bottom: number): void => {
      growSpan(left !== right && top !== bottom ? shown : flat, left, top, right, bottom);
      growSpan(line, left, top, right, bottom);
    };

    for (const { cell, rectangle: { left, top, right, bottom } } of print.glyphs) {
      add(left, top, left + (right - left) * getGlyphShare(cell, font, data), bottom);
    }

    for (const { rectangle: { left, top, right, bottom } } of print.buttons) {
      add(left, top, right, bottom);
    }

    if (print.kind === EPrintKind.LINE) {
      lines.push(toSpanRect(line));
    }
  }

  const extent = { bounds: toSpanRect(shown) ?? toSpanRect(flat), lines };

  extents.set(layout, extent);

  return extent;
}
