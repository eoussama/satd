import type { TNullable } from "@eoussama/core";

import type { TAxis } from "../enums/index.ts";
import type { IAxisRect, IMeasure, IRect, ISnapGap } from "../types/index.ts";

import { EAxis } from "../enums/index.ts";
import { getCrossAxis } from "./axis.helper.ts";
import { toAxisRect } from "./rect.helper.ts";



/**
 * @description
 * What lies between two rectangles along an axis
 */
interface IBetween {

  /**
   * @description
   * Where the one it is measured from ends that way
   */
  readonly near: number;

  /**
   * @description
   * Where the one it is measured to starts
   */
  readonly far: number;
}

/**
 * @description
 * The two axes
 */
const AXES: ReadonlyArray<TAxis> = [EAxis.X, EAxis.Y];

/**
 * @description
 * Make a line along an axis between two places, whichever comes first
 *
 * @param axis - The axis it runs along
 * @param first - A place on it
 * @param second - Another
 * @param position - Where it lies on the other axis
 * @returns The line, from the lower place to the higher
 */
function toLine(axis: TAxis, first: number, second: number, position: number): ISnapGap {
  return { axis, start: Math.min(first, second), end: Math.max(first, second), position };
}

/**
 * @description
 * Find what lies between two rectangles along an axis. Two that touch there are apart, by nothing.
 *
 * @param from - The rectangle it is measured from, as the axis sees it
 * @param to - The one it is measured to
 * @returns The two edges that face each other, or null where they share a stretch of the axis
 */
function findBetween(from: IAxisRect, to: IAxisRect): TNullable<IBetween> {
  if (to.start >= from.end) {
    return { near: from.end, far: to.start };
  }

  return to.end <= from.start ? { near: from.start, far: to.end } : null;
}

/**
 * @description
 * Measure how far a rectangle is from another.
 *
 * - Apart along one axis alone, side by side or one over the other: the gap between them, in the middle of the stretch they share of the other axis.
 * - Apart along both: a distance along each, from the middle of a side of the first to the level of the second,
 *   with a line that leads from there to the corner of the second that is nearest.
 * - One in the other, or over a part of it: how far each side is from the same side of the other, in the middle of what the two share.
 *
 * @param from - The rectangle it is measured from
 * @param to - The rectangle it is measured to
 * @returns The distances, with the lines that lead on from them
 */
export function measureRects(from: IRect, to: IRect): IMeasure {
  const sides = AXES.map(axis => ({ axis, first: toAxisRect(from, axis), second: toAxisRect(to, axis) }));
  const between = sides.map(({ first, second }) => findBetween(first, second));
  const [across, down] = between;

  if (across != null && down != null) {
    return {
      gaps: sides.map(({ axis, first }, index) => toLine(axis, between[index]!.near, between[index]!.far, (first.crossStart + first.crossEnd) / 2)),
      leads: sides.map(({ axis, first }, index) => toLine(getCrossAxis(axis), (first.crossStart + first.crossEnd) / 2, between[1 - index]!.far, between[index]!.far)),
    };
  }

  const gaps = sides.flatMap(({ axis, first, second }, index) => {
    // The stretch the two share of the other axis, which they do unless they are apart along it.
    const middle = (Math.max(first.crossStart, second.crossStart) + Math.min(first.crossEnd, second.crossEnd)) / 2;
    const gap = between[index];

    if (gap != null) {
      return [toLine(axis, gap.near, gap.far, middle)];
    }

    return between[1 - index] == null ? [toLine(axis, first.start, second.start, middle), toLine(axis, first.end, second.end, middle)] : [];
  });

  return { gaps, leads: [] };
}
