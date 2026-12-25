import type { IVector3 } from "@satd/model";

import type { IClipPoint, IPicturePoint } from "../types/index.ts";

import { PIXEL_CENTER } from "@satd/raster";

import { CAMERA_POSITION, FAR_PLANE, NEAR_PLANE, PREVIEW_SIZE, VIEW_WINDOW } from "../consts/index.ts";



/**
 * @description
 * Hand a point of the world to the graphics card the way the camera of a model preview does.
 * The camera looks along -y with +z up, so a point is as far in front of it as its y lies below the camera's,
 * and the east, +x, is on the left of the picture.
 * See "The camera as numbers" in docs/models.md.
 *
 * @param point - The point, in the game's world
 * @returns The point as the graphics card takes it, before it divides by the distance
 */
export function toClipPoint(point: IVector3): IClipPoint {
  const distance = CAMERA_POSITION.y - point.y;

  return {
    x: (CAMERA_POSITION.x - point.x) / VIEW_WINDOW,
    y: (point.z - CAMERA_POSITION.z) / VIEW_WINDOW,
    z: (distance - NEAR_PLANE) * FAR_PLANE / (FAR_PLANE - NEAR_PLANE),
    w: distance,
  };
}

/**
 * @description
 * Find where a point lands in the picture, once the graphics card has divided by its distance.
 * Direct3D 9 puts the center of a pixel at a whole coordinate, which is where the painting of a display list
 * has it too: the offset is the one @satd/raster keeps.
 * See "The camera as numbers" in docs/models.md and "Half a pixel" in docs/rendering/sampling.md.
 *
 * @param point - The point as the graphics card takes it, in front of the camera
 * @returns The column and the row of the point, and what the depth buffer holds for it
 */
export function toPicturePoint(point: IClipPoint): IPicturePoint {
  const half = PREVIEW_SIZE / 2;

  return {
    column: half + half * point.x / point.w - PIXEL_CENTER,
    row: half - half * point.y / point.w - PIXEL_CENTER,
    depth: point.z / point.w,
  };
}
