import type { TNonEmptyArray } from "@eoussama/core";



/**
 * @description
 * The smallest zoom, 5%: a world unit takes a twentieth of a screen pixel
 */
export const ZOOM_MIN = 0.05;

/**
 * @description
 * The largest zoom, 6400%: a world unit takes 64 screen pixels
 */
export const ZOOM_MAX = 64;

/**
 * @description
 * The zooms a step in or out stops at, from the smallest to the largest.
 * From 100% up all but 150% are whole, so a world unit takes a whole number of screen pixels at them.
 */
export const ZOOM_STOPS: Readonly<TNonEmptyArray<number>> = [ZOOM_MIN, 0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, ZOOM_MAX];
