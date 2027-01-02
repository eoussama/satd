import type { TNullable } from "@eoussama/core";
import type { IPart } from "@satd/picture";

import type { IFound, ILights } from "../../types/index.ts";

import { getLikeness, stretch } from "./lights.helper.ts";



/**
 * @description
 * How far around its place something is looked for, in pixels
 */
const REACH = 28;

/**
 * @description
 * How many times larger or smaller the letters of a text are looked for where it is not found as it is, and how much wider or higher than that by themselves
 */
const FACTORS: ReadonlyArray<number> = [0.5, 0.57, 0.65, 0.72, 0.8, 0.88, 0.94, 1.06, 1.13, 1.25, 1.4, 1.55, 1.75, 2];
const SHARES: ReadonlyArray<number> = [0.86, 0.91, 0.96, 1, 1.04, 1.09, 1.15];

/**
 * @description
 * Look for a part of the screen around its place in the picture, by every second pixel at first and then right around the best of those
 *
 * @param own - The part of the screen
 * @param spot - Where it is
 * @param other - The picture
 * @returns How much alike the two are in its place, and where they are most alike, or null where the part has no pattern to go by
 */
export function lookAround(own: ILights, spot: IPart, other: ILights): TNullable<IFound> {
  const step = spot.width * spot.height > 4000 ? 2 : 1;
  const here = getLikeness(own, other, spot.x, spot.y, 1);
  let [best, x, y] = [here ?? -1, 0, 0];

  const look = (left: number, top: number, reach: number, stride: number, skip: number): void => {
    for (let down = -reach; down <= reach; down += stride) {
      for (let across = -reach; across <= reach; across += stride) {
        const likeness = getLikeness(own, other, spot.x + left + across, spot.y + top + down, skip);

        if (likeness !== null && likeness > best + 0.001) {
          [best, x, y] = [likeness, left + across, top + down];
        }
      }
    }
  };

  // Nothing is looked for elsewhere that is right where it is.
  if (here === null || here < 0.97) {
    look(0, 0, REACH, 2, step);
    look(x, y, 2, 1, 1);
  }

  if (here === null && best === -1) {
    return null;
  }

  // Between two pixels it is where a curve through the best and the two beside it is highest.
  const settle = (before: TNullable<number>, after: TNullable<number>): number => {
    const bend = before === null || after === null ? 0 : before - 2 * best + after;

    return before === null || after === null || bend >= 0 ? 0 : Math.max(-0.5, Math.min(0.5, (before - after) / (2 * bend)));
  };
  const beside = (across: number, down: number): TNullable<number> => getLikeness(own, other, spot.x + x + across, spot.y + y + down, 1);

  return { here: here ?? 0, best, x, y, exactX: x + settle(beside(-1, 0), beside(1, 0)), exactY: y + settle(beside(0, -1), beside(0, 1)) };
}

/**
 * @description
 * Look for a text in the picture with letters of other sizes
 *
 * @param own - The text as it is on the screen
 * @param spot - Where it is
 * @param other - The picture
 * @param least - How much alike the two have to be at least
 * @returns How many times as wide and as high the letters are there, or null where the text is not found in any size that is so much alike
 */
export function findFactors(own: ILights, spot: IPart, other: ILights, least: number): TNullable<readonly [across: number, down: number]> {
  let [across, down, best] = [1, 1, least];
  const seek = (width: number, height: number, stride: number): void => {
    const size = stretch(own, width, height);
    const step = size.width * size.height > 1500 ? 2 : 1;

    // Its left end, its middle or its right end is where it was, as it is aligned, and its top is.
    for (let y = -10; y <= 10; y += stride) {
      for (let x = Math.min(0, spot.width - size.width) - 8; x <= Math.max(0, spot.width - size.width) + 8; x += stride) {
        const likeness = getLikeness(size, other, spot.x + x, spot.y + y, step);

        if (likeness !== null && likeness > best) {
          [across, down, best] = [width, height, likeness];
        }
      }
    }
  };

  FACTORS.forEach(factor => seek(factor, factor, 2));

  if (best === least) {
    return null;
  }

  // Letters can be wider than they are high, or the other way around: each is settled by itself around what was found.
  const factor = across;

  SHARES.forEach(share => seek(factor * share, factor, 2));

  const width = across;

  SHARES.forEach(share => seek(width, factor * share, 2));

  return [across, down];
}
