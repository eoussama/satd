import type { IPixelSpan } from "../types/index.ts";

import { PIXEL_CENTER } from "../consts/index.ts";



/**
 * @description
 * Find the pixels a rectangle covers along one axis: the columns between its left and its right edge,
 * or the rows between its top and its bottom one.
 * A rectangle is not snapped to whole pixels, and with no antialiasing a pixel is either inside or outside:
 * it is covered when its center lies inside. Under Direct3D 9's fill rule a center that lies exactly on the left
 * or the top edge is inside, and one that lies exactly on the right or the bottom edge is not, so two rectangles
 * that share an edge paint no pixel twice and leave none out.
 * The two edges come in either order: the game draws a rectangle that is turned around all the same.
 * What lies off the surface is cut off, and an edge that is not a finite number covers nothing.
 * See "Rectangles are not snapped", "Half a pixel" and "Edges" in docs/rendering/sampling.md.
 *
 * @param from - Where one edge is, in pixels
 * @param to - Where the edge across from it is, in pixels
 * @param size - How many pixels the surface has along the axis
 * @returns The first pixel that is covered and the one right after the last, which are the same when none is
 */
export function getPixelSpan(from: number, to: number, size: number): IPixelSpan {
  const low = Math.min(from, to);
  const high = Math.max(from, to);

  if (!Number.isFinite(low) || !Number.isFinite(high)) {
    return { start: 0, end: 0 };
  }

  return {
    start: Math.min(Math.max(Math.ceil(low - PIXEL_CENTER), 0), size),
    end: Math.min(Math.max(Math.ceil(high - PIXEL_CENTER), 0), size),
  };
}
