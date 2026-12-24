import { DEFAULT_CAMERA, ZOOM_MAX, ZOOM_MIN } from "../consts/index.ts";



/**
 * @description
 * Bring a zoom into its limits, stopping it at either end.
 * What is not a number becomes the zoom a camera starts at.
 *
 * @param zoom - The zoom to bring in
 * @returns The zoom, from ZOOM_MIN to ZOOM_MAX
 */
export function clampZoom(zoom: number): number {
  return Number.isNaN(zoom) ? DEFAULT_CAMERA.zoom : Math.min(Math.max(zoom, ZOOM_MIN), ZOOM_MAX);
}
