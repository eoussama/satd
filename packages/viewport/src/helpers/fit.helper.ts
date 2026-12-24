import type { ICamera, IPoint, IRect, ISize } from "../types/index.ts";

import { toFinite } from "./number.helper.ts";
import { clampZoom } from "./zoom.helper.ts";



/**
 * @description
 * Find the zoom at which a length of the world fills a length of the screen.
 * A length of nothing never fills it, so its zoom has no end, and no room at all is filled at a zoom of zero.
 *
 * @param room - The length of the screen to fill, in pixels
 * @param length - The length of the world to fill it with, counted either way
 * @returns The zoom, which the caller brings into the limits
 */
function toFillingZoom(room: number, length: number): number {
  return length === 0 ? Number.POSITIVE_INFINITY : Math.max(room, 0) / Math.abs(length);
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
 * The zoom stops at its limits: a rectangle too large to show whole is centered at the smallest zoom,
 * and so is any rectangle when the padding leaves it no room.
 * A rectangle with no width is fitted by its height and one with no height by its width.
 * One with neither is centered at the largest zoom.
 *
 * @param rect - The rectangle of the world to show
 * @param viewport - The size of the viewport, in screen pixels
 * @param padding - How many screen pixels to keep free between the rectangle and each edge of the viewport
 * @returns The camera that fits the rectangle
 */
export function fitCamera(rect: IRect, viewport: ISize, padding = 0): ICamera {
  const zoom = Math.min(
    toFillingZoom(viewport.width - padding * 2, rect.width),
    toFillingZoom(viewport.height - padding * 2, rect.height),
  );
  const center: IPoint = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };

  return centerCamera(center, zoom, viewport);
}
