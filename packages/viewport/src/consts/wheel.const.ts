/**
 * @description
 * How many pixels a line of a wheel counts for.
 * Three lines are a notch of most mouse wheels, and so are about 100 pixels where a browser tells a wheel in pixels.
 */
export const WHEEL_LINE_PIXELS = 100 / 3;

/**
 * @description
 * How many pixels a page of a wheel counts for
 */
export const WHEEL_PAGE_PIXELS = 800;

/**
 * @description
 * How much a pixel of a wheel zooms, as the natural logarithm of the factor it gives.
 * A notch of a mouse wheel, about 100 pixels, zooms by e^0.2: a little over a fifth.
 */
export const WHEEL_ZOOM_RATE = 0.002;

/**
 * @description
 * How much a pixel of a pinch zooms, in the same unit.
 * Chromium tells a pinch as a wheel of 100 times the natural logarithm of how far the fingers spread,
 * so at this rate the zoom follows the fingers.
 */
export const PINCH_ZOOM_RATE = 0.01;

/**
 * @description
 * The most one delta of a wheel zooms by, as the natural logarithm of the factor: what a notch of a mouse wheel gives.
 * A wheel turned with the control key held is told as a pinch is, and this keeps its notch from zooming five times as far.
 */
export const WHEEL_ZOOM_MAX_STEP = 0.2;
