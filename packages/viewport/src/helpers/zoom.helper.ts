import { DEFAULT_CAMERA, ZOOM_MAX, ZOOM_MIN, ZOOM_STOPS } from "../consts/index.ts";



/**
 * @description
 * How near a stop a zoom has to be to count as on it, as a part of the zoom: a millionth.
 * A zoom that was multiplied away from a stop and back lands a hair off it, and a step from there onto the stop would show nothing.
 */
const STOP_TOLERANCE = 1e-6;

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

/**
 * @description
 * Find the stop a step in goes to: the first one above the zoom.
 * A zoom between two stops goes to the one above it, and the largest zoom stays where it is.
 *
 * @param zoom - The zoom to step in from
 * @returns The stop above the zoom, or the largest zoom when there is none
 */
export function toNextZoomStop(zoom: number): number {
  const current = clampZoom(zoom);

  return ZOOM_STOPS.find(stop => stop > current * (1 + STOP_TOLERANCE)) ?? ZOOM_MAX;
}

/**
 * @description
 * Find the stop a step out goes to: the last one below the zoom.
 * A zoom between two stops goes to the one below it, and the smallest zoom stays where it is.
 *
 * @param zoom - The zoom to step out from
 * @returns The stop below the zoom, or the smallest zoom when there is none
 */
export function toPreviousZoomStop(zoom: number): number {
  const current = clampZoom(zoom);

  return ZOOM_STOPS.findLast(stop => stop < current * (1 - STOP_TOLERANCE)) ?? ZOOM_MIN;
}
