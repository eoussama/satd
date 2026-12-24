import type { TAxis, TRectAlignment } from "../enums/index.ts";
import type { IPoint, IRect } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { SNAP_TOLERANCE } from "../consts/index.ts";
import { EAxis, ERectAlignment } from "../enums/index.ts";
import { getBounds, getSize, getStart } from "./rect.helper.ts";



/**
 * @description
 * The axis each alignment moves rectangles on, and how far along a rectangle its line is:
 * 0 where the rectangle starts, 0.5 at its center, 1 where it ends
 */
const LINES: Record<TRectAlignment, readonly [axis: TAxis, ratio: number]> = {
  [ERectAlignment.LEFT]: [EAxis.X, 0],
  [ERectAlignment.CENTER]: [EAxis.X, 0.5],
  [ERectAlignment.RIGHT]: [EAxis.X, 1],
  [ERectAlignment.TOP]: [EAxis.Y, 0],
  [ERectAlignment.MIDDLE]: [EAxis.Y, 0.5],
  [ERectAlignment.BOTTOM]: [EAxis.Y, 1],
};

/**
 * @description
 * Align rectangles on one line of what they are aligned to: its left, center or right, or its top, middle or bottom.
 * Without a frame they are aligned to the bounds of them all, as a selection is. With one they are aligned to it, as to the game's screen.
 * A rectangle moves on one axis only, and one already on the line stays exactly where it is.
 *
 * @param rects - The rectangles to align
 * @param alignment - The line to align them on
 * @param frame - The rectangle to align them to, when it is not their own bounds
 * @returns The new position of each rectangle, in the order given
 */
export function alignRects(rects: ReadonlyArray<IRect>, alignment: TRectAlignment, frame?: IRect): Array<IPoint> {
  const target = frame ?? getBounds(rects);

  if (isNil(target)) {
    return [];
  }

  const [axis, ratio] = LINES[alignment];

  return rects.map((rect) => {
    const start = getStart(rect, axis);
    const place = getStart(target, axis) + (getSize(target, axis) - getSize(rect, axis)) * ratio;

    return { x: rect.x, y: rect.y, [axis]: Math.abs(place - start) <= SNAP_TOLERANCE ? start : place };
  });
}
