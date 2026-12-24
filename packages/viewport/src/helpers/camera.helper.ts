import type { ICamera, IPoint, TCameraInit } from "../types/index.ts";

import { DEFAULT_CAMERA } from "../consts/index.ts";
import { toFinite } from "./number.helper.ts";
import { clampZoom, toNextZoomStop, toPreviousZoomStop } from "./zoom.helper.ts";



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

/**
 * @description
 * Move the camera so that what it shows moves by a distance on the screen, as dragging the canvas by hand does:
 * what was under the pointer when the drag began stays under it.
 *
 * @param camera - The camera to move
 * @param distance - How far what is shown moves, in screen pixels
 * @returns The moved camera
 */
export function panBy(camera: ICamera, distance: IPoint): ICamera {
  const zoom = clampZoom(camera.zoom);

  return {
    x: toFinite(camera.x - distance.x / zoom),
    y: toFinite(camera.y - distance.y / zoom),
    zoom,
  };
}

/**
 * @description
 * Set the zoom of the camera, keeping the world point under a place on the screen under it.
 * The zoom stops at its limits, and a camera that is already at the zoom it ends at does not move.
 *
 * @param camera - The camera to zoom
 * @param zoom - The zoom to set
 * @param anchor - The place on the screen that keeps showing the same world point, such as the cursor
 * @returns The zoomed camera
 */
export function zoomTo(camera: ICamera, zoom: number, anchor: IPoint): ICamera {
  const from = clampZoom(camera.zoom);
  const to = clampZoom(zoom);

  // The anchor shows the world point that is anchor / zoom away from the camera, before and after.
  // The camera moves by the difference between the two, which is nothing at all when the zoom stays.
  const shift = 1 / from - 1 / to;

  return {
    x: toFinite(camera.x + anchor.x * shift),
    y: toFinite(camera.y + anchor.y * shift),
    zoom: to,
  };
}

/**
 * @description
 * Multiply the zoom of the camera by a factor, keeping the world point under a place on the screen under it.
 * A factor above 1 zooms in and one below 1 zooms out, as far as the limits.
 *
 * @param camera - The camera to zoom
 * @param factor - What the zoom is multiplied by
 * @param anchor - The place on the screen that keeps showing the same world point, such as the cursor
 * @returns The zoomed camera
 */
export function zoomBy(camera: ICamera, factor: number, anchor: IPoint): ICamera {
  return zoomTo(camera, clampZoom(camera.zoom) * factor, anchor);
}

/**
 * @description
 * Step the zoom of the camera in to the next stop, as a key or a button does,
 * keeping the world point under a place on the screen under it.
 * A camera at the largest zoom stays as it is.
 *
 * @param camera - The camera to zoom
 * @param anchor - The place on the screen that keeps showing the same world point, such as the viewport's center
 * @returns The zoomed camera
 */
export function zoomIn(camera: ICamera, anchor: IPoint): ICamera {
  return zoomTo(camera, toNextZoomStop(camera.zoom), anchor);
}

/**
 * @description
 * Step the zoom of the camera out to the previous stop, as a key or a button does,
 * keeping the world point under a place on the screen under it.
 * A camera at the smallest zoom stays as it is.
 *
 * @param camera - The camera to zoom
 * @param anchor - The place on the screen that keeps showing the same world point, such as the viewport's center
 * @returns The zoomed camera
 */
export function zoomOut(camera: ICamera, anchor: IPoint): ICamera {
  return zoomTo(camera, toPreviousZoomStop(camera.zoom), anchor);
}
