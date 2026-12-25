import type { ITextDraw, TFont } from "@satd/model";
import type { IRect } from "@satd/snap";

import { EAlignment, EFont, isTextFont } from "@satd/model";



/**
 * @description
 * How far the pen moves for a letter when proportional is off, as a multiple of the letter size's x:
 * the one fixed width each font has, 27 in fonts 0 and 2 and 20 in fonts 1 and 3
 */
const FIXED_ADVANCES: Partial<Record<TFont, number>> = {
  [EFont.GOTHIC]: 27,
  [EFont.SUBTITLES]: 20,
  [EFont.MENU]: 27,
  [EFont.PRICEDOWN]: 20,
};

/**
 * @description
 * How far one line of text is from the next, as a multiple of the letter size's y
 */
const LINE_PITCH = 9;

/**
 * @description
 * How tall the rectangle of a letter is, as a multiple of the letter size's y
 */
const LETTER_HEIGHT = 10;

/**
 * @description
 * Count the letters of each line of a text.
 * A line ends at ~n~, and any other pair of tildes holds a token, which takes no room.
 *
 * @param text - The text, as a script passes it
 * @returns How many letters each line has, in order
 */
function countLetters(text: string): Array<number> {
  return text.split("~n~").map(line => line.replace(/~[^~]*~/g, "").length);
}

/**
 * @description
 * Tell the rectangle a TextDraw takes on the canvas, in canvas units.
 *
 * This is the one place the editor takes that rectangle from, and for now what it gives is an approximation.
 * The layout package, which lays a TextDraw out the way the game does, is not there yet: its bounds take the place of this.
 *
 * - A sprite and a model preview are exact: their rectangle starts at their position and is as large as their text size.
 * - Text is worked out from its position, its letter size and the letters of its lines. Every letter is taken
 *   to be as wide as the font's fixed width, though with proportional on each has a width of its own that only the fonts tell.
 *   Lines break at ~n~ only, never at the text size, and neither the box, the outline nor the shadow is counted.
 *
 * @param textdraw - The TextDraw to measure
 * @returns The rectangle, with its left and its top where the alignment puts them
 */
export function getTextDrawBounds(textdraw: ITextDraw): IRect {
  const { position, letterSize, textSize, alignment, font, text } = textdraw;

  if (!isTextFont(font)) {
    return { x: position.x, y: position.y, width: textSize.x, height: textSize.y };
  }

  const lines = countLetters(text);
  const width = Math.max(...lines) * (FIXED_ADVANCES[font] ?? 0) * Math.abs(letterSize.x);
  const height = ((lines.length - 1) * LINE_PITCH + LETTER_HEIGHT) * Math.abs(letterSize.y);
  const shifts = { [EAlignment.LEFT]: 0, [EAlignment.CENTER]: width / 2, [EAlignment.RIGHT]: width };

  return { x: position.x - shifts[alignment], y: position.y, width, height };
}
