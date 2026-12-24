import type { TNullable } from "@eoussama/core";

import type { TAxis } from "../enums/index.ts";
import type { IAxisRect, IRect } from "../types/index.ts";

import { EAxis } from "../enums/index.ts";
import { getCrossAxis } from "./axis.helper.ts";



/**
 * @description
 * Read where a rectangle starts on an axis: its left side on the x axis, its top on the y axis.
 * The field is read by its name, which an engine does faster than by a key that changes from one call to the next.
 *
 * @param rect - The rectangle to read
 * @param axis - The axis to read it on
 * @returns The x or the y of the rectangle
 */
export function getStart(rect: IRect, axis: TAxis): number {
  return axis === EAxis.X ? rect.x : rect.y;
}

/**
 * @description
 * Read how much room a rectangle takes on an axis: its width on the x axis, its height on the y axis
 *
 * @param rect - The rectangle to read
 * @param axis - The axis to read it on
 * @returns The width or the height of the rectangle
 */
export function getSize(rect: IRect, axis: TAxis): number {
  return axis === EAxis.X ? rect.width : rect.height;
}

/**
 * @description
 * Read where a rectangle ends on an axis: its right side on the x axis, its bottom on the y axis
 *
 * @param rect - The rectangle to read
 * @param axis - The axis to read it on
 * @returns Where the rectangle starts on the axis, plus its size on it
 */
export function getEnd(rect: IRect, axis: TAxis): number {
  return getStart(rect, axis) + getSize(rect, axis);
}

/**
 * @description
 * See a rectangle as one axis does: where it starts and ends on that axis, and on the other.
 * What goes through thousands of rectangles on every move of the pointer reads them this way, once, ahead of time.
 *
 * @param rect - The rectangle to see
 * @param axis - The axis to see it from
 * @returns The rectangle, as the axis sees it
 */
export function toAxisRect(rect: IRect, axis: TAxis): IAxisRect {
  const cross = getCrossAxis(axis);

  return { start: getStart(rect, axis), end: getEnd(rect, axis), crossStart: getStart(rect, cross), crossEnd: getEnd(rect, cross) };
}

/**
 * @description
 * Find the smallest rectangle that holds every rectangle of a list, such as the box around a selection
 *
 * @param rects - The rectangles to hold
 * @returns The rectangle that holds them all, or null if there is none to hold
 */
export function getBounds(rects: ReadonlyArray<IRect>): TNullable<IRect> {
  if (rects.length === 0) {
    return null;
  }

  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  for (const rect of rects) {
    left = Math.min(left, rect.x);
    top = Math.min(top, rect.y);
    right = Math.max(right, rect.x + rect.width);
    bottom = Math.max(bottom, rect.y + rect.height);
  }

  return { x: left, y: top, width: right - left, height: bottom - top };
}
