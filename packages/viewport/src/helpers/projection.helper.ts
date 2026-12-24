import type { ICamera, IPoint, IRect } from "../types/index.ts";

import { toFinite } from "./number.helper.ts";
import { clampZoom } from "./zoom.helper.ts";



/**
 * @description
 * Find the world point a place on the screen shows
 *
 * @param camera - The camera the world is looked at from
 * @param point - The place on the screen, in pixels from the viewport's top left corner
 * @returns The world point under that place
 */
export function screenToWorld(camera: ICamera, point: IPoint): IPoint {
  const zoom = clampZoom(camera.zoom);

  return {
    x: toFinite(point.x / zoom + camera.x),
    y: toFinite(point.y / zoom + camera.y),
  };
}

/**
 * @description
 * Find the place on the screen a world point shows at, which is outside the viewport when the point is out of view
 *
 * @param camera - The camera the world is looked at from
 * @param point - The world point
 * @returns Its place on the screen, in pixels from the viewport's top left corner
 */
export function worldToScreen(camera: ICamera, point: IPoint): IPoint {
  const zoom = clampZoom(camera.zoom);

  return {
    x: toFinite((point.x - camera.x) * zoom),
    y: toFinite((point.y - camera.y) * zoom),
  };
}

/**
 * @description
 * Find how long a distance on the screen is in the world
 *
 * @param camera - The camera the world is looked at from
 * @param distance - The distance on the screen, in pixels
 * @returns The same distance in world units
 */
export function screenToWorldDistance(camera: ICamera, distance: number): number {
  return toFinite(distance / clampZoom(camera.zoom));
}

/**
 * @description
 * Find how long a distance in the world is on the screen
 *
 * @param camera - The camera the world is looked at from
 * @param distance - The distance in world units
 * @returns The same distance in screen pixels
 */
export function worldToScreenDistance(camera: ICamera, distance: number): number {
  return toFinite(distance * clampZoom(camera.zoom));
}

/**
 * @description
 * Find the rectangle of the world a rectangle of the screen shows
 *
 * @param camera - The camera the world is looked at from
 * @param rect - The rectangle on the screen, in pixels from the viewport's top left corner
 * @returns The same rectangle in the world
 */
export function screenToWorldRect(camera: ICamera, rect: IRect): IRect {
  return {
    ...screenToWorld(camera, rect),
    width: screenToWorldDistance(camera, rect.width),
    height: screenToWorldDistance(camera, rect.height),
  };
}

/**
 * @description
 * Find the rectangle of the screen a rectangle of the world shows in, which is outside the viewport when it is out of view
 *
 * @param camera - The camera the world is looked at from
 * @param rect - The rectangle in the world
 * @returns The same rectangle on the screen, in pixels from the viewport's top left corner
 */
export function worldToScreenRect(camera: ICamera, rect: IRect): IRect {
  return {
    ...worldToScreen(camera, rect),
    width: worldToScreenDistance(camera, rect.width),
    height: worldToScreenDistance(camera, rect.height),
  };
}
