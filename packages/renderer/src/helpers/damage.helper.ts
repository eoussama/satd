import type { IRectangle } from "@satd/layout";

import { AREA_COUNT, AREA_SLACK } from "../consts/index.ts";



/**
 * @description
 * Tell how many pixels a rectangle holds
 *
 * @param area - The rectangle, by the pixels it holds
 * @returns The number of pixels
 */
function countPixels(area: IRectangle): number {
  return (area.right - area.left) * (area.bottom - area.top);
}

/**
 * @description
 * Find the smallest rectangle around two
 *
 * @param one - A rectangle
 * @param other - Another
 * @returns The rectangle around both
 */
function unite(one: IRectangle, other: IRectangle): IRectangle {
  return {
    left: Math.min(one.left, other.left),
    top: Math.min(one.top, other.top),
    right: Math.max(one.right, other.right),
    bottom: Math.max(one.bottom, other.bottom),
  };
}

/**
 * @description
 * Add the pixels a run covers to the parts of a screen that are to be painted again.
 * They go with a part they make little larger, and are a part of their own otherwise, for as long as there are not too many:
 * what is painted again is everything that reaches into a part, and each run of the screen is held to each of them.
 *
 * @param areas - The parts, which are written over
 * @param area - The pixels
 */
export function addArea(areas: Array<IRectangle>, area: IRectangle): void {
  let best = -1;
  let least = Infinity;

  for (const [index, other] of areas.entries()) {
    const waste = countPixels(unite(other, area)) - countPixels(other) - countPixels(area);

    if (waste < least) {
      best = index;
      least = waste;
    }
  }

  const other = areas[best];

  if (other === undefined || (least > AREA_SLACK && areas.length < AREA_COUNT)) {
    areas.push(area);
  }
  else {
    areas[best] = unite(other, area);
  }
}
