import type { ICamera, IPoint, IRect, ISize, TInsetsInit } from "../types/index.ts";

import { panBy } from "./camera.helper.ts";
import { toFinite } from "./number.helper.ts";
import { clampZoom } from "./zoom.helper.ts";



/**
 * @description
 * Find the zoom at which a length of the world fills a length of the screen.
 * A length of nothing never fills it, so its zoom has no end, and no room is filled at a zoom of zero or less.
 *
 * @param room - The length of the screen to fill, in pixels
 * @param length - The length of the world to fill it with, counted either way
 * @returns The zoom, which the caller brings into the limits
 */
function toFillingZoom(room: number, length: number): number {
  return length === 0 ? Number.POSITIVE_INFINITY : room / Math.abs(length);
}

/**
 * @description
 * Find the camera that shows a world point at the center of the viewport, at a zoom
 *
 * @param point - The world point to center on
 * @param zoom - The zoom of the camera, which stops at its limits
 * @param viewport - The size of the viewport, in screen pixels
 * @returns The camera centered on the point
 */
export function centerCamera(point: IPoint, zoom: number, viewport: ISize): ICamera {
  const clamped = clampZoom(zoom);

  return {
    x: toFinite(point.x - viewport.width / 2 / clamped),
    y: toFinite(point.y - viewport.height / 2 / clamped),
    zoom: clamped,
  };
}

/**
 * @description
 * Find the camera that shows a rectangle of the world whole and as large as it goes, at the center of the viewport.
 * Where something covers the viewport from some of its edges, as rulers do along its top and its left,
 * the rectangle is fitted to what is left of the viewport and centered there, with the padding kept free inside it.
 * The zoom stops at its limits: a rectangle too large to show whole is centered at the smallest zoom,
 * and so is any rectangle when the padding or the insets leave it no room.
 * A rectangle with no width is fitted by its height and one with no height by its width.
 * One with neither is centered at the largest zoom.
 * An inset that is not a number covers nothing.
 *
 * @param rect - The rectangle of the world to show
 * @param viewport - The size of the viewport, in screen pixels
 * @param padding - How many screen pixels to keep free between the rectangle and each edge of what is left of the viewport
 * @param insets - How much of the viewport is covered from each of its edges, in screen pixels
 * @returns The camera that fits the rectangle
 */
export function fitCamera(rect: IRect, viewport: ISize, padding = 0, insets: TInsetsInit = {}): ICamera {
  const left = toFinite(insets.left ?? 0);
  const top = toFinite(insets.top ?? 0);
  const room: ISize = {
    width: viewport.width - left - toFinite(insets.right ?? 0),
    height: viewport.height - top - toFinite(insets.bottom ?? 0),
  };
  const zoom = Math.min(
    toFillingZoom(room.width - padding * 2, rect.width),
    toFillingZoom(room.height - padding * 2, rect.height),
  );
  const center: IPoint = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };

  // The rectangle is centered in a viewport as large as what is left, which is then moved out from under what covers the left and the top.
  return panBy(centerCamera(center, zoom, room), { x: left, y: top });
}
