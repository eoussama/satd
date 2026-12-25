import type { IVector3 } from "@satd/model";

import type { TModelView } from "../enums/model-view.enum.ts";

import { EModelView } from "../enums/model-view.enum.ts";



/**
 * @description
 * How a preview is turned for each ready view, in degrees about the three axes of the game (docs/rendering/previews.md, "Rotation").
 * A turn about z swings the front of the model to the side, and one about x below zero shows its top.
 */
export const VIEWS: Readonly<Record<TModelView, IVector3>> = {
  [EModelView.FRONT]: { x: 0, y: 0, z: 0 },
  [EModelView.QUARTER]: { x: -15, y: 0, z: -35 },
  [EModelView.SIDE]: { x: 0, y: 0, z: -90 },
  [EModelView.BACK]: { x: 0, y: 0, z: 180 },
};

/**
 * @description
 * The ready views in the order they are offered in, each with what its button says and what it is called in full
 */
export const VIEW_OPTIONS: ReadonlyArray<readonly [view: TModelView, label: string, title: string]> = [
  [EModelView.FRONT, "Front", "Turn it to its front"],
  [EModelView.QUARTER, "3/4", "Turn it to three quarters, from a little above"],
  [EModelView.SIDE, "Side", "Turn it to its side"],
  [EModelView.BACK, "Back", "Turn it to its back"],
];

/**
 * @description
 * How many degrees a preview turns for each pixel it is dragged in its small view: across the whole of it, about half a turn
 */
export const DEGREES_PER_PIXEL = 1;

/**
 * @description
 * How many degrees an arrow key turns a preview in its small view, and how many with Shift held
 */
export const TURN_STEPS = [5, 45] as const;

/**
 * @description
 * How much further away a notch of the wheel, or a press of the minus key, puts the camera of a preview: a tenth
 */
export const ZOOM_STEP = 1.1;

/**
 * @description
 * How far the wheel turns for one step of the camera, in pixels: a notch of a mouse wheel.
 * A trackpad tells of as much in many small turns.
 */
export const WHEEL_NOTCH = 100;

/**
 * @description
 * How near and how far the small view puts the camera. The number can be typed beyond both.
 */
export const ZOOM_REACH = [0.1, 20] as const;

/**
 * @description
 * How long the panel has to rest after it was scrolled before the wheel zooms the preview the pointer came to lie over, in milliseconds
 */
export const SCROLL_REST = 300;
