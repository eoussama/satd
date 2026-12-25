import type { IPoint, TWheelMode } from "@satd/viewport";

import type { TWheelAction } from "../enums/wheel-action.enum.ts";
import type { IWheelMove, IWheelTurn } from "../types/wheel.type.ts";

import { toWheelPixels, toZoomFactor } from "@satd/viewport";
import { EWheelAction } from "../enums/wheel-action.enum.ts";



/**
 * @description
 * How far what is shown moves when a turn of the wheel does not pan
 */
const STILL: IPoint = { x: 0, y: 0 };

/**
 * @description
 * Tell how far a turn of the wheel pans.
 * Shift turns a wheel that only goes up and down sideways, where the browser has not done so already.
 *
 * @param turn - The turn of the wheel
 * @returns How far what is shown moves, in CSS pixels
 */
function toPan(turn: IWheelTurn): IPoint {
  const mode = turn.deltaMode as TWheelMode;
  const x = toWheelPixels(turn.deltaX, mode);
  const y = toWheelPixels(turn.deltaY, mode);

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
 *
 * @param turn - The turn of the wheel, as the browser tells of it
 * @param action - What the wheel does by itself, as the settings have it
 * @returns What the turn multiplies the zoom by, and how far it pans
 */
export function readWheel(turn: IWheelTurn, action: TWheelAction): IWheelMove {
  const mode = turn.deltaMode as TWheelMode;

  if (turn.ctrlKey || turn.metaKey) {
    return { zoom: toZoomFactor(turn.deltaY, mode, turn.ctrlKey), pan: STILL };
  }

  if (action === EWheelAction.PAN || turn.shiftKey || turn.deltaY === 0) {
    return { zoom: 1, pan: toPan(turn) };
  }

  return { zoom: toZoomFactor(turn.deltaY, mode, false), pan: STILL };
}
