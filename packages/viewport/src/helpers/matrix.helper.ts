import type { ICamera, ISize, TMatrix3 } from "../types/index.ts";

import { toFinite } from "./number.helper.ts";
import { clampZoom } from "./zoom.helper.ts";



/**
 * @description
 * Find how much of clip space, which is two across, a world unit takes along one axis.
 * A viewport with no length along the axis gives it none.
 *
 * @param zoom - How many screen pixels a world unit takes
 * @param length - The length of the viewport along the axis, in screen pixels
 * @returns How many clip units a world unit takes
 */
function toClipScale(zoom: number, length: number): number {
  return length === 0 ? 0 : toFinite(zoom * 2 / length);
}

/**
 * @description
 * Give the camera as the matrix a WebGL renderer uploads: nine numbers, column after column,
 * as uniformMatrix3fv takes them with its transpose flag off.
 * A shader multiplies it by a world point as the column (x, y, 1) and gets where the point is in clip space:
 * x from -1 at the viewport's left edge to 1 at its right, and y from -1 at its bottom edge to 1 at its top.
 * Clip space counts y up where the world and the screen count it down, so the matrix flips it.
 * The device pixel ratio has no part in it, since clip space spans the viewport whatever a pixel is:
 * for a drawing buffer counted in device pixels, the viewport is its size divided by the ratio.
 *
 * @param camera - The camera the world is looked at from
 * @param viewport - The size of the viewport, in screen pixels
 * @returns The matrix that takes a world point to clip space
 */
export function toClipMatrix(camera: ICamera, viewport: ISize): TMatrix3 {
  const zoom = clampZoom(camera.zoom);
  const scaleX = toClipScale(zoom, viewport.width);
  const scaleY = toClipScale(zoom, viewport.height);

  return [
    // The first column, which scales x.
    scaleX,
    0,
    0,

    // The second column, which scales y and flips it.
    0,
    toFinite(-scaleY),
    0,

    // The third column, which moves the camera's own position to the top left corner of clip space.
    toFinite(-camera.x * scaleX - 1),
    toFinite(camera.y * scaleY + 1),
    1,
  ];
}
