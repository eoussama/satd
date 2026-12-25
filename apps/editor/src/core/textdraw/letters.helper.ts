import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IPlacedGlyph, IPrint, IRectangle } from "@satd/layout";
import type { TFont } from "@satd/model";
import type { IRect } from "@satd/viewport";

import { BLANK_SLOT, CELL_WIDTH, getFontSource, getGlyphWidth, REPLACEMENT_SPACE_SLOT } from "@satd/fonts";
import { normalizeRectangle } from "@satd/layout";



/**
 * @description
 * Find the smallest rectangle that holds some rectangles of a layout, whichever way each is turned
 *
 * @param rectangles - The rectangles
 * @returns The rectangle around them all, in world units, or null when there are none
 */
export function unite(rectangles: Iterable<IRectangle>): TNullable<IRect> {
  let around: TNullable<IRectangle> = null;

  for (const rectangle of rectangles) {
    const { left, top, right, bottom } = normalizeRectangle(rectangle);

    around = around === null
      ? { left, top, right, bottom }
      : { left: Math.min(around.left, left), top: Math.min(around.top, top), right: Math.max(around.right, right), bottom: Math.max(around.bottom, bottom) };
  }

  return around === null ? null : { x: around.left, y: around.top, width: around.right - around.left, height: around.bottom - around.top };
}

/**
 * @description
 * Tell the part of its rectangle a glyph takes: as wide as the glyph itself is.
 *
 * The game stretches a whole cell of the sheet over the rectangle of every glyph, 32 texels wide whatever the glyph,
 * and only moves the pen by the width the glyph has. The rest of the cell is empty: nothing shows there, and the next glyph
 * is drawn over it. After the last glyph of a line there is no next one, so the rectangle of a text that counted
 * whole cells would reach past its last letter, and its middle would lie beside the middle of what is seen.
 * A glyph the widths say nothing of takes its whole cell.
 * See "The glyph rectangle" in docs/rendering/text.md.
 *
 * @param glyph - The glyph, as the game draws it
 * @param font - The font of the text
 * @param data - The widths of the glyphs
 * @returns The part of the rectangle that is the glyph's, in pixels of the screen
 */
export function trimGlyph(glyph: IPlacedGlyph, font: TFont, data: IFontData): IRectangle {
  const { cell, rectangle } = glyph;
  const source = getFontSource(font);

  // The one glyph drawn from the first cell is the exclamation mark of font 3, whose width is kept past the others.
  const slot = cell === BLANK_SLOT ? REPLACEMENT_SPACE_SLOT : cell;
  const width = source === null ? null : getGlyphWidth(data, source, { slot, cell }, true);

  return { ...rectangle, right: rectangle.left + (rectangle.right - rectangle.left) * Math.min(1, (width ?? CELL_WIDTH) / CELL_WIDTH) };
}

/**
 * @description
 * List what a print draws, each as the part of the screen it takes: its glyphs, as wide as each is, and its buttons
 *
 * @param print - The print, which is a line of a text or one of the copies that make its shadow or its outline
 * @param font - The font of the text
 * @param data - The widths of the glyphs
 * @returns The rectangles, in pixels of the screen
 */
export function toDrawnRectangles(print: IPrint, font: TFont, data: IFontData): Array<IRectangle> {
  return [...print.glyphs.map(glyph => trimGlyph(glyph, font, data)), ...print.buttons.map(button => button.rectangle)];
}

/**
 * @description
 * Check if a rectangle takes any room. One with no width or no height does not, and the game fills no pixel for it,
 * as for every letter of a text whose letter size is 0 across.
 *
 * @param rectangle - The rectangle, by its four edges
 * @returns True if something of it can show, false otherwise
 */
export function takesRoom(rectangle: IRectangle): boolean {
  return rectangle.left !== rectangle.right && rectangle.top !== rectangle.bottom;
}
