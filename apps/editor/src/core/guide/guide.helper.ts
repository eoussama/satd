import type { TNullable } from "@eoussama/core";
import type { IGuide, TAxis } from "@satd/snap";

import { EAxis } from "@satd/snap";
import { GUIDE_LIMIT } from "../consts/guide.const.ts";
import { formatNumber } from "../properties/number.helper.ts";



/**
 * @description
 * How many decimals the place of a guide has at most, which are the ones a field shows
 */
const DECIMALS = 4;

/**
 * @description
 * Bring a place to one a guide can be at, with no more decimals than a field shows
 *
 * @param position - The place, in canvas units
 * @returns The nearest place a guide can be at
 */
export function clampGuide(position: number): number {
  // A zero has no sign, whichever side it was reached from.
  return Number(Math.min(GUIDE_LIMIT, Math.max(-GUIDE_LIMIT, position)).toFixed(DECIMALS)) + 0;
}

/**
 * @description
 * Find a guide by its id
 *
 * @param guides - The guides
 * @param id - The id, or null for none
 * @returns The guide, or null when it is not among them
 */
export function findGuide(guides: ReadonlyArray<IGuide>, id: TNullable<string>): TNullable<IGuide> {
  return id === null ? null : guides.find(guide => guide.id === id) ?? null;
}

/**
 * @description
 * Move a guide, and leave the others where they are
 *
 * @param guides - The guides
 * @param id - The id of the guide
 * @param position - Where it goes, in canvas units
 * @returns The guides with that one moved, or the same guides when it is there already or not among them
 */
export function moveGuide(guides: ReadonlyArray<IGuide>, id: string, position: number): ReadonlyArray<IGuide> {
  const guide = findGuide(guides, id);
  const next = clampGuide(position);

  return guide === null || guide.position === next ? guides : guides.map(other => other === guide ? { ...guide, position: next } : other);
}

/**
 * @description
 * Take a guide away
 *
 * @param guides - The guides
 * @param id - The id of the guide
 * @returns The others, or the same guides when it is not among them
 */
export function removeGuide(guides: ReadonlyArray<IGuide>, id: string): ReadonlyArray<IGuide> {
  return findGuide(guides, id) === null ? guides : guides.filter(guide => guide.id !== id);
}

/**
 * @description
 * Say which way guides on an axis run. One on the x axis stands upright, at an x.
 *
 * @param axis - The axis
 * @returns The word, as a sentence starts with it
 */
export function getGuideWay(axis: TAxis): string {
  return axis === EAxis.X ? "Vertical" : "Horizontal";
}

/**
 * @description
 * Say which guide it is in words: which way it runs, and where
 *
 * @param guide - The guide
 * @returns The words, such as "Vertical guide at 320"
 */
export function describeGuide(guide: Pick<IGuide, "axis" | "position">): string {
  return `${getGuideWay(guide.axis)} guide at ${formatNumber(guide.position)}`;
}
