import type { ICamera, IPoint, ISize } from "@satd/viewport";

import type { ICursorReadout } from "../types/cursor.type.ts";

import { screenToWorld } from "@satd/viewport";
import { getUnitSize, worldToCanvas } from "./units.helper.ts";



/**
 * @description
 * The most decimals a position is shown with, which the largest zoom calls for
 */
const MAX_DECIMALS = 3;

/**
 * @description
 * Tell how many decimals a position in canvas units is worth showing with:
 * none while a unit takes a pixel or less, and one more for each ten times as many pixels it takes
 *
 * @param pixelsPerUnit - How many CSS pixels a canvas unit takes
 * @returns The number of decimals, from none to three
 */
export function getPositionDecimals(pixelsPerUnit: number): number {
  return pixelsPerUnit > 0 ? Math.min(MAX_DECIMALS, Math.max(0, Math.ceil(Math.log10(pixelsPerUnit)))) : 0;
}

/**
 * @description
 * Tell where the pointer is on the game's screen, in canvas units and in pixels of the target screen.
 * A pointer off the screen is told the same way: below zero before it, and past its size beyond it.
 *
 * @param position - Where the pointer is over the stage, in CSS pixels from its top left corner
 * @param camera - The camera the document is looked at from
 * @param screen - The target screen, in pixels
 * @returns The position, both ways, and how many decimals the canvas units are worth
 */
export function readCursor(position: IPoint, camera: ICamera, screen: ISize): ICursorReadout {
  const world = screenToWorld(camera, position);
  const unit = getUnitSize(screen);

  return {
    units: worldToCanvas(world, screen),
    pixels: { x: Math.floor(world.x), y: Math.floor(world.y) },
    decimals: getPositionDecimals(Math.max(unit.x, unit.y) * camera.zoom),
  };
}
