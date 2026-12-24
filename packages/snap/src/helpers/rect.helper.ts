import type { TNullable } from "@eoussama/core";

import type { TAxis } from "../enums/index.ts";
import type { IRect } from "../types/index.ts";

import { EAxis } from "../enums/index.ts";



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
