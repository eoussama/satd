import type { TNullable } from "@eoussama/core";
import type { IRect, TMatrix3 } from "@satd/viewport";

import type { IPlacement } from "../types/index.ts";

import { WHOLE_TOLERANCE } from "../consts/index.ts";



/**
 * @description
 * Bring how many device pixels a pixel of a screen takes onto a whole number when it lies within a hair of one:
 * a whole number of device pixels for each pixel of the screen, or a whole number of pixels of the screen
 * for each device pixel
 *
 * @param scale - How many device pixels a pixel of the screen takes along an axis, above zero
 * @returns The scale on a whole number, or null when it lies near none
 */
export function toWholeScale(scale: number): TNullable<number> {
  const whole = Math.round(scale);
  const inverse = Math.round(1 / scale);

  if (whole >= 1 && Math.abs(scale - whole) <= WHOLE_TOLERANCE) {
    return whole;
  }

  return inverse >= 1 && Math.abs(1 / scale - inverse) <= WHOLE_TOLERANCE ? 1 / inverse : null;
}

/**
 * @description
 * Move a place onto the nearest device pixel along one axis.
 * A place halfway between two device pixels goes to the one before it, left or above, which is where snapCamera
 * of @satd/viewport takes a camera that puts the origin of the world there. A place within a hair of halfway
 * is taken to be halfway: a corner comes back from clip space a hair to one side of where the camera puts it,
 * or to the other, and going by that hair would move the same screen one way across and the other way down.
 *
 * @param place - The place, in device pixels
 * @returns The device pixel it is moved onto
 */
function toDevicePixel(place: number): number {
  // Adding 0 leaves no negative zero behind.
  return Math.ceil(place - 0.5 - WHOLE_TOLERANCE) + 0;
}

/**
 * @description
 * Find where a screen that sits in the world lands on the canvas, through the camera.
 * The matrix of the camera takes the corners of its rectangle to clip space, and from there they go to device pixels,
 * counted from the top left corner of the canvas. Each axis is taken on its own.
 * Where a pixel of the screen takes a whole number of device pixels, the screen is moved onto the nearest
 * device pixel, by half a device pixel at most: every pixel of the screen then covers the same number of device
 * pixels, and two cameras a fraction of a device pixel apart show the same picture, or the same picture one
 * device pixel further. A screen that lands halfway between two device pixels is moved onto the one before it,
 * left and up, every time and on both axes. That is where a camera that is snapped beforehand puts a screen
 * whose corner lies a whole number of device pixels from the origin of the world. A screen that lies between them
 * is moved by its own corner, and a camera that is snapped beforehand can leave it one device pixel further.
 * The same is done where a device pixel takes a whole number of pixels of the screen, so that each device pixel
 * shows whole pixels of the screen. At any other zoom the screen stays where the camera puts it.
 * A rectangle with a width or a height below zero is the same area told from the opposite side:
 * the screen is not mirrored.
 *
 * @param matrix - The camera as toClipMatrix of @satd/viewport gives it
 * @param rect - The rectangle of the world the screen covers
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param canvasWidth - How many device pixels wide the canvas is
 * @param canvasHeight - How many device pixels tall the canvas is
 * @returns Where the screen lands, or null when none of it shows on the canvas
 */
export function placeLayer(matrix: TMatrix3, rect: IRect, width: number, height: number, canvasWidth: number, canvasHeight: number): TNullable<IPlacement> {
  const left = (matrix[0] * Math.min(rect.x, rect.x + rect.width) + matrix[6] + 1) / 2 * canvasWidth;
  const top = (1 - matrix[4] * Math.min(rect.y, rect.y + rect.height) - matrix[7]) / 2 * canvasHeight;
  const across = matrix[0] * Math.abs(rect.width) / 2 * canvasWidth / width;
  const down = -matrix[4] * Math.abs(rect.height) / 2 * canvasHeight / height;

  // A screen with no size on the canvas shows nothing, and neither does one a camera cannot place.
  if (!(across > 0 && down > 0 && Number.isFinite(left + top + across + down))) {
    return null;
  }

  const wholeAcross = toWholeScale(across);
  const wholeDown = toWholeScale(down);
  const origin = { x: wholeAcross === null ? left : toDevicePixel(left), y: wholeDown === null ? top : toDevicePixel(top) };
  const scale = { x: wholeAcross ?? across, y: wholeDown ?? down };
  const bounds = {
    left: Math.max(Math.floor(origin.x), 0),
    top: Math.max(Math.floor(origin.y), 0),
    right: Math.min(Math.ceil(origin.x + scale.x * width), canvasWidth),
    bottom: Math.min(Math.ceil(origin.y + scale.y * height), canvasHeight),
  };

  return bounds.right > bounds.left && bounds.bottom > bounds.top ? { origin, scale, bounds } : null;
}
