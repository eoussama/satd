import type { IVector2 } from "@satd/model";

import type { IRectangle } from "../types/index.ts";



/**
 * @description
 * Turn a rectangle the right way around: its left edge left of its right one, and its top above its bottom.
 * The game paints a rectangle that is turned around all the same, over the same place on the screen.
 *
 * @param rectangle - The rectangle, whichever way it is turned
 * @returns The same place on the screen, the right way around
 */
export function normalizeRectangle(rectangle: IRectangle): IRectangle {
  return {
    left: Math.min(rectangle.left, rectangle.right),
    top: Math.min(rectangle.top, rectangle.bottom),
    right: Math.max(rectangle.left, rectangle.right),
    bottom: Math.max(rectangle.top, rectangle.bottom),
  };
}

/**
 * @description
 * Check if a rectangle holds a point, the way the client tests the cursor against a click area:
 * from its left and top edges up to, and not including, its right and bottom ones.
 * A rectangle that is turned around, or that has no width or no height, holds no point.
 * See "Which TextDraw is hit" in docs/rendering/selection.md.
 *
 * @param rectangle - The rectangle
 * @param point - The point, in pixels from the left and the top of the screen
 * @returns True if the point lies in the rectangle, false otherwise
 */
export function isPointInRectangle(rectangle: IRectangle, point: IVector2): boolean {
  return rectangle.left <= point.x && point.x < rectangle.right && rectangle.top <= point.y && point.y < rectangle.bottom;
}
