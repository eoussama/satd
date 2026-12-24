import type { TAxis, TDistribution } from "../enums/index.ts";
import type { IPoint, IRect } from "../types/index.ts";

import { SNAP_TOLERANCE } from "../consts/index.ts";
import { EDistribution } from "../enums/index.ts";
import { getEnd, getSize, getStart } from "./rect.helper.ts";



/**
 * @description
 * Distribute rectangles along an axis, so that the gaps between them or their centers are evenly spaced.
 * The first and the last, by where their centers are on the axis, stay where they are, and those between are spread.
 * Rectangles with one center keep the order they were given in, and fewer than three have nothing to spread.
 * With too little room for gaps, the rectangles overlap by equal amounts instead.
 * A rectangle moves on one axis only, and one already in its place stays exactly where it is.
 *
 * @param rects - The rectangles to distribute
 * @param axis - The axis to distribute them along: the x axis spreads them from left to right
 * @param distribution - Whether the gaps or the centers are evenly spaced
 * @returns The new position of each rectangle, in the order given
 */
export function distributeRects(rects: ReadonlyArray<IRect>, axis: TAxis, distribution: TDistribution): Array<IPoint> {
  const positions: Array<IPoint> = rects.map(rect => ({ x: rect.x, y: rect.y }));
  const [first, ...between] = rects
    .map((rect, index) => {
      const start = getStart(rect, axis);
      const size = getSize(rect, axis);

      return { rect, index, start, size, center: start + size / 2 };
    })
    .sort((one, other) => one.center - other.center);
  const last = between.pop();

  if (first === undefined || last === undefined || between.length === 0) {
    return positions;
  }

  const count = between.length + 1;
  const end = getEnd(first.rect, axis);
  const gap = (last.start - end - between.reduce((sum, item) => sum + item.size, 0)) / count;
  const stride = (last.center - first.center) / count;
  let taken = 0;

  between.forEach(({ rect, index, start, size }, order) => {
    const place = distribution === EDistribution.GAPS
      ? end + gap * (order + 1) + taken
      : first.center + stride * (order + 1) - size / 2;

    taken += size;
    positions[index] = { x: rect.x, y: rect.y, [axis]: Math.abs(place - start) <= SNAP_TOLERANCE ? start : place };
  });

  return positions;
}
