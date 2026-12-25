import type { IVector2 } from "@satd/model";

import type { IScreen } from "../types/index.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";

import { UNIT_X, UNIT_Y } from "../consts/index.ts";



// The game computes all of this in 32-bit floats, and while it draws a frame the processor rounds every step
// of its arithmetic to 32 bits. So does every function here, with Math.fround, in the client's own order:
// the results are then the game's to the last digit, which decides whether a glyph at the edge of the screen is drawn.
// A TextDraw's own numbers reach the client as 32-bit floats too, so they are rounded before they are used.

/**
 * @description
 * Tell how many pixels a unit of the canvas takes on a screen, across and down.
 * The two differ on every common screen, since the canvas is stretched over the whole of it.
 * See "From units to pixels" in docs/rendering/canvas.md.
 *
 * @param screen - The screen
 * @returns The pixels a unit takes across, and the pixels it takes down
 */
export function getPixelsPerUnit(screen: IScreen): IVector2 {
  return {
    x: Math.fround(screen.width * UNIT_X),
    y: Math.fround(screen.height * UNIT_Y),
  };
}

/**
 * @description
 * Find where the client puts text on a screen: the pixel its position on the canvas falls on.
 * The client counts from the right and bottom edges of the screen, which gives a position at 0
 * a hair below 0 on some screens. A sprite and a model preview are placed by another form.
 * See "The form the client uses" and "In floats" in docs/rendering/canvas.md.
 *
 * @param position - The position of the TextDraw, in units
 * @param screen - The screen
 * @returns The same position, in pixels
 */
export function toTextPosition(position: IVector2, screen: IScreen): IVector2 {
  const unit = getPixelsPerUnit(screen);
  const fromRight = Math.fround(CANVAS_WIDTH - Math.fround(position.x));
  const fromBottom = Math.fround(CANVAS_HEIGHT - Math.fround(position.y));

  return {
    x: Math.fround(screen.width - Math.fround(fromRight * unit.x)),
    y: Math.fround(screen.height - Math.fround(fromBottom * unit.y)),
  };
}

/**
 * @description
 * Find the scale the client gives glyphs on a screen, from the letter size of a TextDraw.
 * The scale down carries a half: a letter size of 1 is half a pixel of scale for each unit.
 * See "In floats" in docs/rendering/canvas.md.
 *
 * @param letterSize - The letter size of the TextDraw
 * @param screen - The screen
 * @returns The scale of its glyphs, across and down, in pixels
 */
export function toGlyphScale(letterSize: IVector2, screen: IScreen): IVector2 {
  const across = Math.fround(screen.width * Math.fround(letterSize.x));
  const down = Math.fround(screen.height * Math.fround(letterSize.y));

  return {
    x: Math.fround(across * UNIT_X),
    y: Math.fround(Math.fround(down * UNIT_Y) * 0.5),
  };
}

/**
 * @description
 * Turn one value of the text size of a text TextDraw into pixels.
 * Both values go across the screen for text: the first is the edge lines wrap at,
 * the second the width of centered lines, and it is scaled across too where the click area takes it for a height.
 * See "Scales that use the other axis" in docs/rendering/canvas.md.
 *
 * @param size - One value of the text size, in units
 * @param screen - The screen
 * @returns The same value, in pixels across
 */
export function toTextWidth(size: number, screen: IScreen): number {
  return Math.fround(Math.fround(screen.width * Math.fround(size)) * UNIT_X);
}

/**
 * @description
 * Check if the game draws what stands at a place of the pen.
 * It drops a glyph or a button whole when the pen is left of the screen, above it, right of it or below it,
 * and draws one whose pen is on the screen, whatever part of it then sticks out.
 * See "Glyphs that start off the screen" in docs/rendering/text.md.
 *
 * @param x - Where the pen is, across
 * @param y - Where the pen is, down
 * @param screen - The screen
 * @returns True if the game draws there, false otherwise
 */
export function isOnScreen(x: number, y: number, screen: IScreen): boolean {
  return !(y < 0 || screen.height < y || x < 0 || screen.width < x);
}
