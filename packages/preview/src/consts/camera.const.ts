import type { IVector3 } from "@satd/model";



/**
 * @description
 * How many pixels wide and tall the picture of a model preview is, whatever the size of its TextDraw.
 * See "The target" in docs/rendering/previews.md.
 */
export const PREVIEW_SIZE = 256;

/**
 * @description
 * Where the camera of a model preview stands in the game's world. It looks along -y, with +z up,
 * so the east, +x, is on its left.
 * See "The camera" in docs/rendering/previews.md.
 */
export const CAMERA_POSITION: IVector3 = { x: 0, y: 0, z: 50 };

/**
 * @description
 * The view window of the camera, across and down: the tangent of half its field of view.
 * At a distance d in front of the camera the picture is d wide and d high.
 */
export const VIEW_WINDOW = 0.5;

/**
 * @description
 * How far in front of the camera the nearest thing it draws is
 */
export const NEAR_PLANE = 0.01;

/**
 * @description
 * How far in front of the camera the farthest thing it draws is
 */
export const FAR_PLANE = 300;
