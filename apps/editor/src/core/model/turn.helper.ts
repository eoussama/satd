import type { IVector3 } from "@satd/model";
import type { TWheelMode } from "@satd/viewport";

import type { TModelView } from "../enums/model-view.enum.ts";
import type { TTextDrawEdit } from "../properties/edit.helper.ts";
import type { IWheelTurn } from "../types/wheel.type.ts";

import { formatFloat32, isPreviewFont, toFloat32 } from "@satd/model";
import { tidy } from "@satd/snap";
import { PINCH_ZOOM_RATE, toWheelPixels, WHEEL_ZOOM_RATE } from "@satd/viewport";
import { VIEWS, ZOOM_REACH, ZOOM_STEP } from "../consts/model-view.const.ts";
import { countNotches } from "../stage/wheel.helper.ts";



/**
 * @description
 * How a preview is turned by hand, in degrees, as whoever turns it sees it
 */
export interface ITurn {

  /**
   * @description
   * How far its front goes to the right, below zero for the left: a turn about its own upright axis
   */
  readonly across: number;

  /**
   * @description
   * How far its front goes down, which shows its top, below zero for up
   */
  readonly down: number;

  /**
   * @description
   * How far it rolls clockwise in the picture
   */
  readonly roll: number;
}

/**
 * @description
 * Bring an angle to the one that turns a model the same way and lies above -180 and no higher than 180 degrees
 *
 * @param angle - The angle, in degrees
 * @returns The angle in that range
 */
export function wrapAngle(angle: number): number {
  const turned = ((angle % 360) + 360) % 360;

  return turned > 180 ? tidy(turned - 360, angle) : tidy(turned, angle);
}

/**
 * @description
 * Turn a preview by hand. The game turns a model about z first, then about y and then about x, as seen from the outside
 * (docs/rendering/previews.md, "Rotation"). So a turn about z spins it about its own upright axis however it leans,
 * and one about x tips what comes out of that toward the camera: the two together go around the model
 * the way every viewer of models does, and leave the third at what it is, which rolls it. A positive z swings the front to the right,
 * a positive x tips it up, and a positive y rolls it counterclockwise.
 *
 * @param rotation - How it is turned
 * @param turn - How it is turned on from there
 * @returns How it is turned then, each angle as the game holds it. An angle nothing turns stays the very same.
 */
export function turnRotation(rotation: IVector3, turn: ITurn): IVector3 {
  // An angle is turned on from the decimal it reads as, and not from what the 32 bits behind it add up to.
  const add = (angle: number, delta: number): number => {
    const from = Number(formatFloat32(angle));

    return delta === 0 ? angle : toFloat32(wrapAngle(tidy(from + delta, from, delta)));
  };

  return { x: add(rotation.x, -turn.down), y: add(rotation.y, -turn.roll), z: add(rotation.z, turn.across) };
}

/**
 * @description
 * Make the change that turns a model preview by hand. Any other TextDraw is left as it is.
 *
 * @param turn - How it is turned on
 * @returns The change
 */
export function toTurnEdit(turn: ITurn): TTextDrawEdit {
  return textdraw => isPreviewFont(textdraw.font) && (turn.across !== 0 || turn.down !== 0 || turn.roll !== 0)
    ? { ...textdraw, preview: { ...textdraw.preview, rotation: turnRotation(textdraw.preview.rotation, turn) } }
    : textdraw;
}

/**
 * @description
 * Check if a preview is turned to a ready view
 *
 * @param rotation - How it is turned
 * @param view - The view
 * @returns True if it is, false otherwise
 */
export function isView(rotation: IVector3, view: TModelView): boolean {
  const { x, y, z } = VIEWS[view];

  return wrapAngle(rotation.x) === x && wrapAngle(rotation.y) === y && wrapAngle(rotation.z) === z;
}

/**
 * @description
 * Make the change that turns a model preview to a ready view. Any other TextDraw is left as it is, and so is one that is turned so.
 *
 * @param view - The view
 * @returns The change
 */
export function toViewEdit(view: TModelView): TTextDrawEdit {
  return textdraw => isPreviewFont(textdraw.font) && !isView(textdraw.preview.rotation, view)
    ? { ...textdraw, preview: { ...textdraw.preview, rotation: VIEWS[view] } }
    : textdraw;
}

/**
 * @description
 * Move the camera of a preview closer or further away by steps that look alike at any distance. The zoom of the game multiplies
 * the distance of the camera, so a model gets smaller as it grows. It comes out with three digits at most.
 *
 * @param zoom - The zoom
 * @param steps - How many steps to go away, below zero to come closer
 * @returns The zoom after them, as the game holds it
 */
export function stepZoom(zoom: number, steps: number): number {
  const [nearest, farthest] = ZOOM_REACH;
  const next = Number((zoom * ZOOM_STEP ** steps).toPrecision(3));

  // A zoom that was typed beyond where the steps go is brought back, and not left where it is.
  return toFloat32(Math.min(farthest, Math.max(nearest, next)));
}

/**
 * @description
 * Count the steps a turn of the wheel moves the camera of a preview by. A step is as long as a notch of a mouse wheel,
 * however many turns it is told in, so a trackpad takes the camera no further than a wheel does. A pinch goes further
 * for each pixel, as it does on the canvas. No single turn is more than a step.
 * The unit is asked for before how far: a notch is told by the lines the system gives it, where Firefox tells in lines.
 *
 * @param rest - How far the wheel turned since the last step, in pixels
 * @param turn - The turn of the wheel, as the browser tells of it
 * @returns The steps, below zero to come closer, and how far the wheel has turned since the last of them
 */
export function countZoomSteps(rest: number, turn: IWheelTurn): readonly [steps: number, rest: number] {
  const { deltaMode, deltaY } = turn;

  return countNotches(rest, toWheelPixels(deltaY, deltaMode as TWheelMode) * (turn.ctrlKey ? PINCH_ZOOM_RATE / WHEEL_ZOOM_RATE : 1));
}

/**
 * @description
 * Make the change that moves the camera of a model preview. Any other TextDraw is left as it is.
 *
 * @param steps - How many steps to go away, below zero to come closer
 * @returns The change
 */
export function toZoomEdit(steps: number): TTextDrawEdit {
  return (textdraw) => {
    const zoom = stepZoom(textdraw.preview.zoom, steps);

    return isPreviewFont(textdraw.font) && zoom !== textdraw.preview.zoom ? { ...textdraw, preview: { ...textdraw.preview, zoom } } : textdraw;
  };
}
