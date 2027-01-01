import type { TNullable } from "@eoussama/core";
import type { IPoint, TWheelMode } from "@satd/viewport";

import type { TWheelAction } from "../enums/wheel-action.enum.ts";
import type { IWheelMove, IWheelTurn } from "../types/wheel.type.ts";

import { toWheelPixels, toZoomFactor } from "@satd/viewport";
import { WHEEL_NOTCH } from "../consts/wheel.const.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";



/**
 * @description
 * How far what is shown moves when a turn of the wheel does not pan
 */
const STILL: IPoint = { x: 0, y: 0 };

/**
 * @description
 * What CSS says of an element that the wheel scrolls sideways
 */
const SCROLLED: ReadonlyArray<string> = ["auto", "scroll"];

/**
 * @description
 * Tell how far a turn of the wheel pans.
 * Shift turns a wheel that only goes up and down sideways, where the browser has not done so already.
 *
 * @param turn - The turn of the wheel
 * @returns How far what is shown moves, in CSS pixels
 */
function toPan(turn: IWheelTurn): IPoint {
  const { deltaX, deltaY, deltaMode } = turn;
  const x = toWheelPixels(deltaX, deltaMode as TWheelMode);
  const y = toWheelPixels(deltaY, deltaMode as TWheelMode);

  return turn.shiftKey && x === 0 ? { x: -y, y: 0 } : { x: -x, y: -y };
}

/**
 * @description
 * Tell what a turn of the wheel does to the canvas, which depends on what the user has the wheel do by itself.
 *
 * - With Control or Command held the wheel zooms, whatever the setting. A browser tells the pinch of a trackpad
 *   as a wheel with Control held, in finer steps than a wheel has, so a pinch always zooms.
 * - A wheel that pans goes up, down and sideways as it turns, and sideways with Shift held.
 * - A wheel that zooms does so around the pointer. With Shift held it pans sideways, and so does a wheel
 *   that only turns sideways, which has no zoom to give.
 * - How far is asked before in what unit. Firefox tells of a mouse wheel in pixels to whoever does, as many as it scrolls a page by,
 *   and in lines to whoever asks for the unit first, of which it counts six to a notch: the canvas would fly past there.
 *
 * @param turn - The turn of the wheel, as the browser tells of it
 * @param action - What the wheel does by itself, as the settings have it
 * @returns What the turn multiplies the zoom by, and how far it pans
 */
export function readWheel(turn: IWheelTurn, action: TWheelAction): IWheelMove {
  const { deltaY, deltaMode } = turn;

  if (turn.ctrlKey || turn.metaKey) {
    return { zoom: toZoomFactor(deltaY, deltaMode as TWheelMode, turn.ctrlKey), pan: STILL };
  }

  if (action === EWheelAction.PAN || turn.shiftKey || deltaY === 0) {
    return { zoom: 1, pan: toPan(turn) };
  }

  return { zoom: toZoomFactor(deltaY, deltaMode as TWheelMode, false), pan: STILL };
}

/**
 * @description
 * Count the notches the wheel has turned by. A trackpad tells of a turn in many small ones, which add up to as much as they are long,
 * and no single turn is more than a notch, however far a browser says that a notch of the mouse at hand goes.
 *
 * @param rest - How far the wheel had turned since the last notch, in pixels
 * @param pixels - How far it turns now
 * @returns The notches, below zero for a turn away from the user, and how far the wheel has turned since the last of them
 */
export function countNotches(rest: number, pixels: number): readonly [notches: number, rest: number] {
  const turned = rest + Math.min(WHEEL_NOTCH, Math.max(-WHEEL_NOTCH, pixels));
  const notches = Math.trunc(turned / WHEEL_NOTCH);

  return [notches, turned - notches * WHEEL_NOTCH];
}

/**
 * @description
 * Tell how far a turn of the wheel steps a number up or down. A browser takes a wheel that is turned with Shift held
 * for one that turns sideways, on most systems, and there it is the same turn.
 * The unit is asked for before how far: a notch is told by the lines the system gives it, where Firefox tells in lines.
 *
 * @param turn - The turn of the wheel
 * @returns How far it goes, in pixels, below zero away from the user, and 0 for a turn that is sideways
 */
export function toStepPixels(turn: IWheelTurn): number {
  const { deltaMode, deltaX, deltaY } = turn;

  return toWheelPixels(deltaY === 0 && turn.shiftKey ? deltaX : deltaY, deltaMode as TWheelMode);
}

/**
 * @description
 * Check if a turn of the wheel goes sideways over nothing that scrolls that way any further. Two fingers that do so on a trackpad
 * go back a page, or on to the next, in Safari, whatever the style of the page says of it, unless the page has the turn for itself.
 *
 * @param turn - The turn of the wheel
 * @param target - What the wheel is turned over
 * @returns True if it is, false for a turn that is more up and down, and over what still scrolls
 */
export function isSwipe(turn: IWheelTurn, target: TNullable<EventTarget>): boolean {
  if (Math.abs(turn.deltaX) <= Math.abs(turn.deltaY)) {
    return false;
  }

  for (let element = target instanceof Element ? target : null; element !== null; element = element.parentElement) {
    const { clientWidth, scrollLeft, scrollWidth } = element;
    // What starts at its right edge is scrolled below zero from there.
    const before = getComputedStyle(element).direction === "rtl" ? scrollWidth - clientWidth + scrollLeft : scrollLeft;
    const room = turn.deltaX < 0 ? before : scrollWidth - clientWidth - before;

    // The text of a field scrolls though its style says nothing of it.
    if (room >= 1 && (element instanceof HTMLInputElement || SCROLLED.includes(getComputedStyle(element).overflowX))) {
      return false;
    }
  }

  return true;
}
