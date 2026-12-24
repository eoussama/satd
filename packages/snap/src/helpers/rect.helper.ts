import type { TNullable } from "@eoussama/core";

import type { IRect } from "../types/index.ts";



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
