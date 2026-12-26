import type { IRectangle } from "@satd/layout";

import type { TEdges } from "../tables/game.table.ts";



/**
 * @description
 * Give the edges of a rectangle the way the tables have them
 *
 * @param rectangle - The rectangle
 * @returns Its left, top, right and bottom edge
 */
export function toEdges(rectangle: IRectangle): TEdges {
  return [rectangle.left, rectangle.top, rectangle.right, rectangle.bottom];
}

/**
 * @description
 * Tell which pixels a rectangle paints, the first and the last of them across and down, as they are counted in a picture:
 * the center of a pixel is at a whole number
 *
 * @param rectangle - The rectangle
 * @returns The first column, the first row, the last column and the last row
 */
export function toPainted(rectangle: IRectangle): TEdges {
  return [Math.ceil(rectangle.left), Math.ceil(rectangle.top), Math.ceil(rectangle.right) - 1, Math.ceil(rectangle.bottom) - 1];
}

/**
 * @description
 * Tell how far apart two rectangles are at the edge that is furthest off
 *
 * @param first - The edges of one
 * @param second - The edges of the other
 * @returns How many pixels
 */
export function getGap(first: TEdges, second: TEdges): number {
  return Math.max(...first.map((edge, index) => Math.abs(edge - (second[index] ?? Number.NaN))));
}
