import { DRAG_TOLERANCE } from "../consts/drag.const.ts";
import { formatNumber } from "../properties/number.helper.ts";
import { toNeat } from "../textdraw/neat.helper.ts";



/**
 * @description
 * The most decimals a distance is told with
 */
const DISTANCE_DECIMALS = 2;

/**
 * @description
 * Write how far apart two edges are, in canvas units. A position is kept with few decimals, so each of the two can be a little off,
 * and a gap that was made 10 wide measures 9.993 at one place and 10.003 at the next: it is told as the 10 it is meant to be,
 * since what is left out is less than any screen shows.
 *
 * @param distance - How far apart they are, in world units
 * @param unit - How many world units a canvas unit takes along the axis it is measured on
 * @returns The distance, with two decimals at most
 */
export function formatDistance(distance: number, unit: number): string {
  return formatNumber(Number(toNeat(distance / unit, DRAG_TOLERANCE * 2 / unit).toFixed(DISTANCE_DECIMALS)));
}
