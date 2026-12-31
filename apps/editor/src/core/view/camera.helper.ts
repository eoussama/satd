import type { ICamera, IPoint, IRect, ISize } from "@satd/viewport";

import type { IViewOptions } from "../types/view.type.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";
import { fitCamera, screenToWorld } from "@satd/viewport";
import { FIT_PADDING, RULER_SIZE } from "../consts/view.const.ts";
import { worldToCanvas } from "./units.helper.ts";



/**
 * @description
 * Tell how much of the stage the rulers cover, from its left and from its top
 *
 * @param options - The view options, which say whether the rulers are shown
 * @returns How far the rulers reach into the stage along each axis, in CSS pixels
 */
export function getRulerInsets(options: IViewOptions): IPoint {
  const size = options.rulers ? RULER_SIZE : 0;

  return { x: size, y: size };
}

/**
 * @description
 * Check if a place of the stage is under a ruler, which covers what the canvas shows there
 *
 * @param place - The place, in CSS pixels from the stage's top left corner
 * @param options - The view options, which say whether the rulers are shown
 * @returns True if a ruler covers the place, false otherwise
 */
export function isUnderRuler(place: IPoint, options: IViewOptions): boolean {
  const insets = getRulerInsets(options);

  return place.x < insets.x || place.y < insets.y;
}

/**
 * @description
 * Find the middle of what the rulers leave of the stage: the place a zoom from a key or a button is anchored to
 *
 * @param stage - The size of the stage, in CSS pixels
 * @param options - The view options, which say whether the rulers are shown
 * @returns The middle, in CSS pixels from the top left corner of the stage
 */
export function getViewCenter(stage: ISize, options: IViewOptions): IPoint {
  const insets = getRulerInsets(options);

  return { x: (stage.width + insets.x) / 2, y: (stage.height + insets.y) / 2 };
}

/**
 * @description
 * Find the place of the canvas that shows in the middle of the view, which is where what is new is put.
 * A stage that has not been measured shows nothing yet: the middle of the game's screen stands in for it.
 *
 * @param camera - The camera the document is looked at from
 * @param stage - The size of the stage, in CSS pixels
 * @param screen - The target screen, in pixels
 * @param options - The view options, which say whether the rulers are shown
 * @returns The place, in canvas units
 */
export function getCanvasCenter(camera: ICamera, stage: ISize, screen: ISize, options: IViewOptions): IPoint {
  if (stage.width <= 0 || stage.height <= 0) {
    return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
  }

  return worldToCanvas(screenToWorld(camera, getViewCenter(stage, options)), screen);
}

/**
 * @description
 * Find the camera that shows a rectangle of the world whole and as large as it goes,
 * in the middle of what the rulers leave of the stage, with some room around it.
 * The rulers are what covers the stage from its left and from its top, which the fit of the viewport takes as insets.
 *
 * @param rect - The rectangle to show, in world units
 * @param stage - The size of the stage, in CSS pixels
 * @param options - The view options, which say whether the rulers are shown
 * @param padding - How much room is left around it, in CSS pixels, the usual one unless given
 * @returns The camera that fits the rectangle
 */
export function fitView(rect: IRect, stage: ISize, options: IViewOptions, padding: number = FIT_PADDING): ICamera {
  const insets = getRulerInsets(options);

  return fitCamera(rect, stage, padding, { left: insets.x, top: insets.y });
}

/**
 * @description
 * Check if two cameras show the world the same way
 *
 * @param first - A camera
 * @param second - Another camera
 * @returns True if they are at the same place and the same zoom, false otherwise
 */
export function isSameCamera(first: ICamera, second: ICamera): boolean {
  return first.x === second.x && first.y === second.y && first.zoom === second.zoom;
}
