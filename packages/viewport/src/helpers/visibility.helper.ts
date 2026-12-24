import type { ICamera, IRect, ISize } from "../types/index.ts";

import { screenToWorldRect } from "./projection.helper.ts";



/**
 * @description
 * Check if two stretches of an axis share more than an end.
 * Either may be told from its far end, with a length below zero.
 *
 * @param start - Where the first stretch starts
 * @param length - How far the first stretch runs
 * @param otherStart - Where the second stretch starts
 * @param otherLength - How far the second stretch runs
 * @returns True if each starts before the other ends, false otherwise
 */
function overlaps(start: number, length: number, otherStart: number, otherLength: number): boolean {
  const end = start + length;
  const otherEnd = otherStart + otherLength;

  return Math.min(start, end) < Math.max(otherStart, otherEnd) && Math.min(otherStart, otherEnd) < Math.max(start, end);
}

/**
 * @description
 * Find the rectangle of the world the viewport shows
 *
 * @param camera - The camera the world is looked at from
 * @param viewport - The size of the viewport, in screen pixels
 * @returns The rectangle of the world in view
 */
export function toVisibleRect(camera: ICamera, viewport: ISize): IRect {
  return screenToWorldRect(camera, { x: 0, y: 0, width: viewport.width, height: viewport.height });
}

/**
 * @description
 * Check if any of a rectangle of the world is in view, so that what is not can be left undrawn.
 * A rectangle that only touches an edge of the view is not in it.
 * One with no width or no height is in view when it lies inside, since what it stands for may still draw there.
 *
 * @param camera - The camera the world is looked at from
 * @param viewport - The size of the viewport, in screen pixels
 * @param rect - The rectangle of the world to check
 * @returns True if any of the rectangle is in view, false otherwise
 */
export function isRectVisible(camera: ICamera, viewport: ISize, rect: IRect): boolean {
  const visible = toVisibleRect(camera, viewport);

  return overlaps(visible.x, visible.width, rect.x, rect.width) && overlaps(visible.y, visible.height, rect.y, rect.height);
}
