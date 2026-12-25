import type { ICamera, IPoint, IRect, TPixelRatio } from "../types/index.ts";

import { toFinite } from "./number.helper.ts";
import { clampZoom } from "./zoom.helper.ts";



// What is drawn into a canvas is counted in its own pixels, which are device pixels.
// A world unit takes the zoom times the pixel ratio of them, which goes past the largest zoom on a dense display:
// 192 at the largest zoom where a screen pixel takes three device pixels. Nothing here stops at ZOOM_MAX but the zoom itself.

/**
 * @description
 * Find how many device pixels a world unit takes: the zoom of the camera times the pixel ratio.
 * The zoom stops at its limits, and the product of the two does not.
 *
 * @param camera - The camera the world is looked at from
 * @param pixelRatio - How many device pixels a screen pixel takes
 * @returns The device pixels of one world unit
 */
export function toDeviceScale(camera: ICamera, pixelRatio: TPixelRatio): number {
  return clampZoom(camera.zoom) * (pixelRatio > 0 ? pixelRatio : 1);
}

/**
 * @description
 * Find the place a world point shows at, counted in device pixels from the viewport's top left corner,
 * which is outside the viewport when the point is out of view.
 * It is the place on the screen times the pixel ratio, and it is not rounded: give it the camera a frame is drawn with,
 * which snapCamera makes, for whole world units to land on whole device pixels wherever a world unit takes a whole number of them.
 *
 * @param camera - The camera the world is looked at from
 * @param pixelRatio - How many device pixels a screen pixel takes
 * @param point - The world point
 * @returns Its place, in device pixels
 */
export function worldToDevice(camera: ICamera, pixelRatio: TPixelRatio, point: IPoint): IPoint {
  const scale = toDeviceScale(camera, pixelRatio);

  return {
    x: toFinite((point.x - camera.x) * scale),
    y: toFinite((point.y - camera.y) * scale),
  };
}

/**
 * @description
 * Find the world point a place counted in device pixels shows
 *
 * @param camera - The camera the world is looked at from
 * @param pixelRatio - How many device pixels a screen pixel takes
 * @param point - The place, in device pixels from the viewport's top left corner
 * @returns The world point under that place
 */
export function deviceToWorld(camera: ICamera, pixelRatio: TPixelRatio, point: IPoint): IPoint {
  const scale = toDeviceScale(camera, pixelRatio);

  return {
    x: toFinite(point.x / scale + camera.x),
    y: toFinite(point.y / scale + camera.y),
  };
}

/**
 * @description
 * Find the corner of a device pixel nearest to where a world point shows, which is where a line through the point
 * or the edge of a shape that ends at it is drawn to stay sharp.
 * A point that shows halfway between two corners goes to the one further right, or further down.
 *
 * @param camera - The camera the world is looked at from
 * @param pixelRatio - How many device pixels a screen pixel takes
 * @param point - The world point
 * @returns Its place in whole device pixels, from the viewport's top left corner
 */
export function worldToDevicePixel(camera: ICamera, pixelRatio: TPixelRatio, point: IPoint): IPoint {
  const place = worldToDevice(camera, pixelRatio, point);

  return {
    x: toFinite(Math.round(place.x)),
    y: toFinite(Math.round(place.y)),
  };
}

/**
 * @description
 * Find the device pixels a rectangle of the world is drawn over, each of its edges on the edge of a device pixel.
 * Every edge goes to the corner nearest to it, and the width and the height are what lies between them,
 * so two rectangles that share an edge in the world share it in device pixels too, with no gap and no overlap.
 * A rectangle told from its far side, with a width or a height below zero, comes out told from its near one.
 *
 * @param camera - The camera the world is looked at from
 * @param pixelRatio - How many device pixels a screen pixel takes
 * @param rect - The rectangle in the world
 * @returns The same rectangle in whole device pixels, from the viewport's top left corner
 */
export function worldToDevicePixelRect(camera: ICamera, pixelRatio: TPixelRatio, rect: IRect): IRect {
  const near = worldToDevicePixel(camera, pixelRatio, { x: Math.min(rect.x, rect.x + rect.width), y: Math.min(rect.y, rect.y + rect.height) });
  const far = worldToDevicePixel(camera, pixelRatio, { x: Math.max(rect.x, rect.x + rect.width), y: Math.max(rect.y, rect.y + rect.height) });

  return {
    x: near.x,
    y: near.y,
    width: toFinite(far.x - near.x),
    height: toFinite(far.y - near.y),
  };
}
