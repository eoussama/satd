import type { IScreen } from "@satd/layout";

import { getPixelsPerUnit } from "@satd/layout";



/**
 * @description
 * Find how far a number of units reaches across a screen
 *
 * @param units - How many units
 * @param screen - The screen
 * @returns The same in pixels
 */
export function toPixelsAcross(units: number, screen: IScreen): number {
  return Math.fround(getPixelsPerUnit(screen).x * units);
}

/**
 * @description
 * Find how far a number of units reaches down a screen
 *
 * @param units - How many units
 * @param screen - The screen
 * @returns The same in pixels
 */
export function toPixelsDown(units: number, screen: IScreen): number {
  return Math.fround(getPixelsPerUnit(screen).y * units);
}

/**
 * @description
 * Find a place that the game counts from the right edge of the screen, as it does everything at the right of its HUD
 *
 * @param units - How many units left of the right edge
 * @param screen - The screen
 * @returns The place, in pixels from the left edge
 */
export function fromRight(units: number, screen: IScreen): number {
  return Math.fround(screen.width - toPixelsAcross(units, screen));
}

/**
 * @description
 * Find the top of a part of the HUD. The game keeps room for two lines that show with more health than SA-MP allows,
 * and moves the parts up by it as long as the most health a player can have is 100.
 * See "The right side" in docs/rendering/hud.md.
 *
 * @param top - Where the part is without that, and how far it moves up, in units
 * @param top.at - Where it is
 * @param top.raise - How far it moves
 * @param screen - The screen
 * @returns The top, in pixels
 */
export function toRaisedTop(top: { readonly at: number; readonly raise: number }, screen: IScreen): number {
  return Math.fround(toPixelsDown(top.at, screen) - toPixelsDown(top.raise, screen));
}
