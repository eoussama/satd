import type { TNullable } from "@eoussama/core";
import type { IPoint, IRect, ISize } from "@satd/viewport";

import type { IShownText, TTextRange } from "../types/typing.type.ts";

import { DOTS_GAP, DOTS_MARGIN } from "../consts/words.const.ts";
import { findLine } from "../typing/place.helper.ts";



/**
 * @description
 * Where the row of dots goes, beside the words that are selected on the canvas
 */
export interface IDotsPlace extends IPoint {

  /**
   * @description
   * Whether it is under the words, for want of room over them
   */
  readonly isUnder: boolean;
}

/**
 * @description
 * Find what the words that are selected take on the canvas: across what they take of their first line, and down to the end of their last
 *
 * @param shown - Where a caret stands in the text
 * @param part - Where the words start and end in it
 * @returns The rectangle, in world units
 */
export function findWordsRect(shown: IShownText, part: TTextRange): IRect {
  const [start, end] = part;
  const first = findLine(shown, start);
  const last = Math.max(first, findLine(shown, Math.max(start, end - 1)));
  const line = shown.lines[first];
  const tops = [line?.top ?? 0, shown.lines[last]?.top ?? 0].flatMap(top => [top, top + shown.pitch]);
  const edges = [line?.toX(start) ?? 0, line?.toX(Math.min(end, line.end)) ?? 0];

  return { x: Math.min(...edges), y: Math.min(...tops), width: Math.abs((edges[1] ?? 0) - (edges[0] ?? 0)), height: Math.max(...tops) - Math.min(...tops) };
}

/**
 * @description
 * Find all that the words take on the canvas, on each of their lines. Of those the first can be out of view to a side while another is in the middle of it.
 *
 * @param shown - Where a caret stands in the text
 * @param part - Where the words start and end in it
 * @returns The rectangle, in world units
 */
export function findWordsReach(shown: IShownText, part: TTextRange): IRect {
  const [start, end] = part;
  const { height, y } = findWordsRect(shown, part);
  const lines = shown.lines.slice(findLine(shown, start), findLine(shown, Math.max(start, end - 1)) + 1);
  const edges = lines.flatMap(line => [line.toX(Math.max(start, line.start)), line.toX(Math.min(end, line.end))]);

  return { x: Math.min(...edges), y, width: Math.max(...edges) - Math.min(...edges), height };
}

/**
 * @description
 * Find where the row of dots goes: over the middle of the first line of the words, or under all of them where there is no room over that. It never lies over the words,
 * unless they fill the stage from its top to its bottom, and never goes past the edge of what is seen of it.
 *
 * @param words - What the words take, in CSS pixels from the corner of the stage
 * @param size - How large the row is, with what is said under it
 * @param room - What is seen of the stage
 * @param reach - What the words take on all of their lines, which is no more than on the first unless given
 * @returns The place, in whole CSS pixels from the corner of the stage, or null where none of the words is in view
 */
export function placeDots(words: IRect, size: ISize, room: IRect, reach: IRect = words): TNullable<IDotsPlace> {
  const [right, bottom] = [room.x + room.width, room.y + room.height];

  if (reach.x > right || reach.x + reach.width < room.x || reach.y > bottom || reach.y + reach.height < room.y) {
    return null;
  }

  const over = words.y - DOTS_GAP - size.height;
  const under = words.y + words.height + DOTS_GAP;
  const isUnder = over < room.y + DOTS_MARGIN && under + size.height <= bottom - DOTS_MARGIN;
  const x = Math.max(room.x + DOTS_MARGIN, Math.min(words.x + (words.width - size.width) / 2, right - DOTS_MARGIN - size.width));

  return { x: Math.round(x), y: Math.round(isUnder ? under : Math.max(room.y + DOTS_MARGIN, over)), isUnder };
}
