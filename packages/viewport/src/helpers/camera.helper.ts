import type { ICamera, TCameraInit } from "../types/index.ts";

import { DEFAULT_CAMERA } from "../consts/index.ts";
import { toFinite } from "./number.helper.ts";
import { clampZoom } from "./zoom.helper.ts";



/**
 * @description
 * Create a camera, filling whatever it is not given from the default camera.
 * Its zoom is brought into the limits and its position is made finite, so a camera read back from storage is safe to use.
 *
 * @param init - Whatever differs from the default camera
 * @returns The whole camera
 */
export function createCamera(init: TCameraInit = {}): ICamera {
  return {
    x: toFinite(init.x ?? DEFAULT_CAMERA.x),
    y: toFinite(init.y ?? DEFAULT_CAMERA.y),
    zoom: clampZoom(init.zoom ?? DEFAULT_CAMERA.zoom),
  };
}
