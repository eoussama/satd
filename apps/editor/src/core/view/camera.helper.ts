import type { ICamera, IPoint, IRect, ISize } from "@satd/viewport";

import type { IViewOptions } from "../types/view.type.ts";

import { fitCamera, panBy } from "@satd/viewport";
import { FIT_PADDING, RULER_SIZE } from "../consts/view.const.ts";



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
 * Find the camera that shows a rectangle of the world whole and as large as it goes,
 * in the middle of what the rulers leave of the stage, with some room around it
 *
 * @param rect - The rectangle to show, in world units
 * @param stage - The size of the stage, in CSS pixels
 * @param options - The view options, which say whether the rulers are shown
 * @returns The camera that fits the rectangle
 */
export function fitView(rect: IRect, stage: ISize, options: IViewOptions): ICamera {
  const insets = getRulerInsets(options);
  const room = { width: Math.max(0, stage.width - insets.x), height: Math.max(0, stage.height - insets.y) };

  // The rectangle is fitted to the room beside the rulers, then moved out from under them.
  return panBy(fitCamera(rect, room, FIT_PADDING), insets);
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
