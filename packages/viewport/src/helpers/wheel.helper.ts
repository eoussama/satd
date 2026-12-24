import type { TWheelMode } from "../enums/index.ts";

import { PINCH_ZOOM_RATE, WHEEL_LINE_PIXELS, WHEEL_PAGE_PIXELS, WHEEL_ZOOM_MAX_STEP, WHEEL_ZOOM_RATE } from "../consts/index.ts";
import { EWheelMode } from "../enums/index.ts";
import { toFinite } from "./number.helper.ts";



/**
 * @description
 * How many pixels one of each unit of a wheel counts for
 */
const UNIT_PIXELS: Record<TWheelMode, number> = {
  [EWheelMode.PIXEL]: 1,
  [EWheelMode.LINE]: WHEEL_LINE_PIXELS,
  [EWheelMode.PAGE]: WHEEL_PAGE_PIXELS,
};

/**
 * @description
 * Turn a wheel delta into pixels, whatever unit the wheel tells it in.
 * A wheel that scrolls pans the camera by the opposite of what this gives along each axis.
 *
 * @param delta - The delta of the wheel along one axis
 * @param mode - The unit the delta is in
 * @returns The delta in pixels
 */
export function toWheelPixels(delta: number, mode: TWheelMode): number {
  return toFinite(delta * UNIT_PIXELS[mode]);
}

/**
 * @description
 * Turn a wheel delta into the factor to zoom by.
 * A delta below zero, the wheel turned away or the fingers spread, zooms in, and one above zero zooms out.
 * Deltas add up: the same distance zooms as far in one notch of a mouse wheel as in the many small deltas of a trackpad,
 * and turning back as far gives back the zoom it began at.
 * No single delta zooms further than a notch of a mouse wheel does.
 *
 * @param delta - The vertical delta of the wheel
 * @param mode - The unit the delta is in
 * @param isPinch - True for a pinch, which a browser tells as a wheel with the control key held
 * @returns The factor to multiply the zoom by, which is 1 for no delta
 */
export function toZoomFactor(delta: number, mode: TWheelMode, isPinch: boolean): number {
  const rate = isPinch ? PINCH_ZOOM_RATE : WHEEL_ZOOM_RATE;
  const step = -toWheelPixels(delta, mode) * rate;

  return Math.exp(Math.min(Math.max(step, -WHEEL_ZOOM_MAX_STEP), WHEEL_ZOOM_MAX_STEP));
}
