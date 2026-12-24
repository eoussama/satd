/**
 * @description
 * How many device pixels a screen pixel takes along an axis, which a browser calls devicePixelRatio.
 * Everything on the screen is counted in CSS pixels, each of which a display draws with this many of its own.
 * Only what has to land on device pixels takes the ratio, and nothing else changes with it.
 * One that is not above zero counts as 1.
 */
export type TPixelRatio = number;
