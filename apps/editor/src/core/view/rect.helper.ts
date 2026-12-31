import type { IRect } from "@satd/viewport";



/**
 * @description
 * Check if two rectangles are the same
 *
 * @param first - A rectangle
 * @param second - Another one, in the same units
 * @returns True if they are at one place and of one size, false otherwise
 */
export function isSameRect(first: IRect, second: IRect): boolean {
  return first.x === second.x && first.y === second.y && first.width === second.width && first.height === second.height;
}
