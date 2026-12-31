import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TAlignment } from "@satd/model";

import { CANVAS_WIDTH, DEFAULT_TEXTDRAW, EAlignment, isTextFont, toFloat32 } from "@satd/model";
import { toNeat } from "../textdraw/neat.helper.ts";



/**
 * @description
 * How far from what it works out to be a number that is written may be, in canvas units: nothing on a screen tells as little
 */
const TOLERANCE = 0.001;

/**
 * @description
 * The text size across the canvas of a text that was given none, which is far beyond the screen
 */
const UNSET = DEFAULT_TEXTDRAW.textSize.x;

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
 * What a text was before it was aligned
 */
interface IOrigin {

  /**
   * @description
   * The position it was given with the side. What it was counts for as long as it has that.
   */
  readonly given: ITextDraw["position"];

  /**
   * @description
   * The numbers it had, with the side they are of
   */
  readonly before: Pick<ITextDraw, "alignment" | "position" | "textSize">;
}

/**
 * @description
 * What the texts that were aligned were before, by the text size each was given with the side. A number that is worked out is rounded, and some say nothing
 * at another side, so every text goes back to what it was by this, and to a third side from there. It holds until its position or its text size is another.
 */
const origins = new WeakMap<ITextDraw["textSize"], IOrigin>();

/**
 * @description
 * Tell the edges a text was given across the canvas: those of its box and of the area a click lands on, which its lines are kept between.
 * See "The three meanings of the text size" in docs/rendering/layout.md.
 *
 * - Aligned to the right the two are apart: the text size has the area a click lands on, and the box starts at the left of the screen.
 *   The first are the ones it was given. The others are those of a box where no click lands.
 * - A box is drawn between its two edges whichever way they stand, and lines have no room between such.
 * - Of a box whose edge was never set, which runs off the screen, the edges are those of what shows.
 *
 * @param textdraw - The text
 * @returns The edges, or null when it was given none, or none with room between them
 */
function readRoom(textdraw: ITextDraw): TNullable<IRoom> {
  const { alignment, position: { x }, textSize, useBox } = textdraw;
  const isCentered = alignment === EAlignment.CENTER;
  const across = isCentered ? textSize.y : textSize.x;
  const isSet = across !== UNSET;

  if (alignment === EAlignment.RIGHT) {
    // At the right edge of the screen the number that says nothing is also that of the whole screen.
    const isClicked = across > x && (isSet || x === CANVAS_WIDTH);

    return isClicked ? { left: x - (across - x), right: x } : useBox && x > 0 ? { left: 0, right: x } : null;
  }

  const [start, end] = isCentered ? [x - across / 2, x + across / 2] : [x, across];

  if (!isSet) {
    const [left, right] = [Math.max(start, 0), Math.min(end, CANVAS_WIDTH)];

    return useBox && left < right ? { left, right } : null;
  }

  return start < end || (useBox && start !== end) ? { left: Math.min(start, end), right: Math.max(start, end) } : null;
}

/**
 * @description
 * Tell the number of the text size across the canvas for a text that keeps its position, as it was given no edges.
 * One whose lines have all the room there is keeps that, as every text does that is aligned to the right, whatever its text size.
 * One with no room, which has each word on a line of its own and is not clicked, has none at the other side.
 *
 * @param textdraw - The text, as it was
 * @param alignment - The side it goes to
 * @returns The number
 */
function toRoomless(textdraw: ITextDraw, alignment: TAlignment): number {
  const { position, textSize } = textdraw;
  const across = textdraw.alignment === EAlignment.CENTER ? textSize.y : textSize.x;

  if (across === UNSET || textdraw.alignment === EAlignment.RIGHT) {
    return UNSET;
  }

  return alignment === EAlignment.CENTER ? 0 : textdraw.alignment === EAlignment.CENTER ? position.x : across;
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
 * The one thing that cannot stay is the box of a text aligned to the right, which starts at the left of the screen whatever is set.
 * A text with no edges of its own keeps its position, which its lines go around then, and a sprite and a model preview have the side written and nothing else.
 * One that goes back to the side it was at has every number it had there.
 *
 * @param textdraw - The TextDraw
 * @param alignment - The side
 * @returns The aligned TextDraw
 */
export function alignText(textdraw: ITextDraw, alignment: TAlignment): ITextDraw {
  if (!isTextFont(textdraw.font) || textdraw.alignment === alignment) {
    return { ...textdraw, alignment };
  }

  const origin = origins.get(textdraw.textSize);
  const before = origin?.given === textdraw.position ? origin.before : { alignment: textdraw.alignment, position: textdraw.position, textSize: textdraw.textSize };

  if (before.alignment === alignment) {
    return { ...textdraw, ...before };
  }

  const text = { ...textdraw, ...before };
  const isCentered = alignment === EAlignment.CENTER;
  const height = before.alignment === EAlignment.CENTER ? before.textSize.x : before.textSize.y;
  const room = readRoom(text);
  const width = room === null ? 0 : room.right - room.left;
  const x = room === null ? before.position.x : toKept(isCentered ? room.left + width / 2 : alignment === EAlignment.RIGHT ? room.right : room.left);
  const across = room === null ? toRoomless(text, alignment) : toKept(isCentered ? width : alignment === EAlignment.RIGHT ? room.right + width : room.right);
  const position = { x, y: before.position.y };
  const textSize = isCentered ? { x: height, y: across } : { x: across, y: height };

  origins.set(textSize, { given: position, before });

  return { ...textdraw, alignment, position, textSize };
}
