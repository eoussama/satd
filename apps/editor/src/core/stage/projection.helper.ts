import type { IRect } from "@satd/viewport";

import type { IContentFrame } from "../types/frame.type.ts";
import type { IProjection } from "../types/projection.type.ts";

import { snapCamera } from "@satd/viewport";



/**
 * @description
 * Tell how the world is put on the canvas for a frame, in device pixels.
 * The camera is moved by half a device pixel at most, so that the corner of the game's screen lands on the corner of a pixel
 * and its edges are sharp. Only the frame is drawn with that camera: the one that pans and zooms stays as it is.
 *
 * @param frame - The frame to draw, of which the camera and the pixel ratio are read
 * @returns The projection of the frame
 */
export function getProjection(frame: Pick<IContentFrame, "camera" | "ratio">): IProjection {
  const camera = snapCamera(frame.camera, frame.ratio);

  return { x: camera.x, y: camera.y, scale: camera.zoom * frame.ratio };
}

/**
 * @description
 * Find the column of device pixels a world x starts at
 *
 * @param projection - The projection of the frame
 * @param x - The x, in world units
 * @returns The x on the canvas, in whole device pixels
 */
export function projectX(projection: IProjection, x: number): number {
  return Math.round((x - projection.x) * projection.scale);
}

/**
 * @description
 * Find the row of device pixels a world y starts at
 *
 * @param projection - The projection of the frame
 * @param y - The y, in world units
 * @returns The y on the canvas, in whole device pixels
 */
export function projectY(projection: IProjection, y: number): number {
  return Math.round((y - projection.y) * projection.scale);
}

/**
 * @description
 * Find the rectangle of the canvas a rectangle of the world takes, each of its edges on the edge of a device pixel.
 * A rectangle told from its far side, with a width or a height below zero, comes out told from its near one.
 *
 * @param projection - The projection of the frame
 * @param rect - The rectangle, in world units
 * @returns The rectangle on the canvas, in whole device pixels
 */
export function projectRect(projection: IProjection, rect: IRect): IRect {
  const x = projectX(projection, Math.min(rect.x, rect.x + rect.width));
  const y = projectY(projection, Math.min(rect.y, rect.y + rect.height));

  return {
    x,
    y,
    width: projectX(projection, Math.max(rect.x, rect.x + rect.width)) - x,
    height: projectY(projection, Math.max(rect.y, rect.y + rect.height)) - y,
  };
}

/**
 * @description
 * Tell how many device pixels a length in CSS pixels takes: a whole number, and never less than one,
 * so that a line of one CSS pixel is a sharp line on any display
 *
 * @param length - The length, in CSS pixels
 * @param ratio - How many device pixels a CSS pixel takes
 * @returns The length in whole device pixels
 */
export function toDevicePixels(length: number, ratio: number): number {
  return Math.max(1, Math.round(length * ratio));
}
