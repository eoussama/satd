/**
 * @description
 * How many bytes a pixel takes: red, green, blue and alpha
 */
const CHANNELS = 4;

/**
 * @description
 * How many pixels are read back to see whether the browser gives what was drawn
 */
const PROBE = 8;

/**
 * @description
 * How far a channel can be from what was drawn. A browser may change a few of them by one, which nobody sees.
 */
const NOISE = 1;

/**
 * @description
 * Check if the browser gives back the black that was drawn on a canvas. One that is set to keep sites from knowing it by its graphics,
 * as Firefox can be, gives stripes in the place of what was drawn, and says nothing of it.
 *
 * @param context - The canvas, black in its top left corner for eight pixels
 * @returns True if it does, false otherwise
 */
export function givesBack(context: Pick<CanvasImageData, "getImageData">): boolean {
  return context.getImageData(0, 0, PROBE, 1).data.every((value, index) => Math.abs(value - (index % CHANNELS === CHANNELS - 1 ? 0xFF : 0)) <= NOISE);
}
