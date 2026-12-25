/**
 * @description
 * Tell how many device pixels a length in CSS pixels takes: the nearest whole number, and never less than one,
 * so that what is that long starts and ends on the edge of a device pixel on any display
 *
 * @param length - The length, in CSS pixels
 * @param ratio - How many device pixels a CSS pixel takes
 * @returns The length in whole device pixels
 */
export function toDevicePixels(length: number, ratio: number): number {
  return Math.max(1, Math.round(length * ratio));
}

/**
 * @description
 * Tell how many device pixels thick a line of one CSS pixel is drawn: as many whole ones as fit in a CSS pixel,
 * and never less than one. That is how a browser draws a border of one pixel, so a line of the stage is as thick
 * as the borders of the panels beside it on any display: one device pixel where a CSS pixel takes one and a half, not two.
 *
 * @param ratio - How many device pixels a CSS pixel takes
 * @returns The thickness of the line in whole device pixels
 */
export function getLineWidth(ratio: number): number {
  return Math.max(1, Math.floor(ratio));
}
