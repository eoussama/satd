import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TAlignment } from "@satd/model";

import { DEFAULT_TEXTDRAW, EAlignment, isTextFont, toFloat32 } from "@satd/model";
import { toNeat } from "../textdraw/neat.helper.ts";



/**
 * @description
 * How far from what it works out to be a number that is written may be, in canvas units: nothing on a screen tells as little
 */
const TOLERANCE = 0.001;

/**
 * @description
 * The two edges across the canvas a text is kept between, in canvas units
 */
interface IRoom {

  /**
   * @description
   * The left edge
   */
  readonly left: number;

  /**
   * @description
   * The right edge
   */
  readonly right: number;
}

/**
 * @description
 * Tell the edges a text was given across the canvas: those its box and its click area have, and its lines are kept between.
 * For a text aligned to the right they are those of its click area alone.
 * See "The three meanings of the text size" in docs/rendering/layout.md.
 *
 * @param textdraw - The text
 * @returns The edges, or null when it was given none: the size a TextDraw starts with is far beyond the screen, and one that leaves no room is no edge
 */
function readRoom(textdraw: ITextDraw): TNullable<IRoom> {
  const { alignment, position, textSize, useBox } = textdraw;

  if (alignment === EAlignment.CENTER) {
    return textSize.y === DEFAULT_TEXTDRAW.textSize.y || textSize.y <= 0 ? null : { left: position.x - textSize.y / 2, right: position.x + textSize.y / 2 };
  }

  const reach = textSize.x - position.x;

  if (textSize.x === DEFAULT_TEXTDRAW.textSize.x || reach === 0) {
    return null;
  }

  if (alignment === EAlignment.RIGHT) {
    return reach < 0 ? null : { left: position.x - reach, right: position.x };
  }

  // A box is drawn between its two edges, whichever way they stand. Lines have no room between such.
  return reach < 0 ? useBox ? { left: textSize.x, right: position.x } : null : { left: position.x, right: textSize.x };
}

/**
 * @description
 * Write a number that was worked out as the game holds it, with no more decimals than tell
 *
 * @param value - The number, in canvas units
 * @returns The number to keep
 */
function toKept(value: number): number {
  return toFloat32(toNeat(value, TOLERANCE));
}

/**
 * @description
 * Align a text to a side, and keep it where it is: its lines go to that side of the edges they had, and the box and the area a click lands on stay.
 *
 * The game anchors a text at the side it is aligned to, and reads another width or another edge from each number of its text size for each side.
 * With the side alone changed, a button would leave its place, its box would be as wide as it was high to click, and a click far under it would count.
 * A text with no edges of its own keeps its position, which its lines go around then, and a sprite and a model preview have the side written and nothing else.
 *
 * @param textdraw - The TextDraw
 * @param alignment - The side
 * @returns The aligned TextDraw
 */
export function alignText(textdraw: ITextDraw, alignment: TAlignment): ITextDraw {
  const { position, textSize } = textdraw;

  if (!isTextFont(textdraw.font) || textdraw.alignment === alignment) {
    return { ...textdraw, alignment };
  }

  const wasCentered = textdraw.alignment === EAlignment.CENTER;
  const isCentered = alignment === EAlignment.CENTER;
  const [across, height] = wasCentered ? [textSize.y, textSize.x] : [textSize.x, textSize.y];
  const room = readRoom(textdraw);

  if (room === null) {
    return { ...textdraw, alignment, textSize: isCentered ? { x: height, y: across } : { x: across, y: height } };
  }

  const { left, right } = room;
  const width = right - left;
  const x = isCentered ? left + width / 2 : alignment === EAlignment.RIGHT ? right : left;
  const end = isCentered ? width : alignment === EAlignment.RIGHT ? right + width : right;
  const reach = toKept(end);

  return { ...textdraw, alignment, position: { x: toKept(x), y: position.y }, textSize: isCentered ? { x: height, y: reach } : { x: reach, y: height } };
}
