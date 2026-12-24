import type { TNullable } from "@eoussama/core";

import type { TAxis } from "../enums/index.ts";
import type { IRect, ISnapCandidate, ISnapGap, ISnapLine, ISnapOptions, ISnapResult, ISnapTargets } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { SNAP_TOLERANCE } from "../consts/index.ts";
import { EAxis } from "../enums/index.ts";
import { getCrossAxis } from "./axis.helper.ts";
import { snapToGrid } from "./grid.helper.ts";
import { getSize } from "./rect.helper.ts";



/**
 * @description
 * What a moved rectangle has beside it on an axis: its row, the neighbors that share a stretch of the other axis with it
 */
interface IRow {

  /**
   * @description
   * The gaps between neighbors of the row that follow one another, from the start of the axis to its end.
   * The gap the rectangle is in is not one of them.
   */
  readonly gaps: ReadonlyArray<ISnapGap>;

  /**
   * @description
   * The neighbor the rectangle comes after, or null if it comes after none or is over one
   */
  readonly before: TNullable<IRect>;

  /**
   * @description
   * The neighbor the rectangle comes before, or null if it comes before none or is over one
   */
  readonly after: TNullable<IRect>;
}

/**
 * @description
 * Find the first candidate at or after a place, among candidates sorted by position
 *
 * @param candidates - The candidates of one axis, sorted by position
 * @param position - The place to look from
 * @returns The index of the candidate, or the number of candidates when they are all before the place
 */
function findIndex(candidates: ReadonlyArray<ISnapCandidate>, position: number): number {
  let low = 0;
  let high = candidates.length;

  while (low < high) {
    const middle = (low + high) >>> 1;

    if (candidates[middle]!.position < position) {
      low = middle + 1;
    }
    else {
      high = middle;
    }
  }

  return low;
}

/**
 * @description
 * Find the candidate nearest to one line of a rectangle, and where the rectangle starts once that line is on it.
 * Only a candidate within the threshold counts.
 * Of a candidate before the line and one after it, as near as each other, the one before wins.
 *
 * @param candidates - The candidates of one axis, sorted by position
 * @param start - Where the rectangle starts on the axis
 * @param offset - How far after its start the line of the rectangle is
 * @param threshold - How near a candidate has to be
 * @returns Where the rectangle starts once its line is on the nearest candidate, or null if none is near
 */
function findNearest(candidates: ReadonlyArray<ISnapCandidate>, start: number, offset: number, threshold: number): TNullable<number> {
  const line = start + offset;
  const index = findIndex(candidates, line);
  const before = index > 0 ? candidates[index - 1] : undefined;
  const after = candidates[index];
  const isBeforeNear = before !== undefined && line - before.position <= threshold;
  const isAfterNear = after !== undefined && after.position - line <= threshold;

  if (isBeforeNear && (!isAfterNear || line - before.position <= after.position - line)) {
    return before.position - offset;
  }

  return isAfterNear ? after.position - offset : null;
}

/**
 * @description
 * Pick, of two places a rectangle could start at, the one nearer to where it starts now.
 * Of two as near as each other, the one toward the start of the axis wins.
 *
 * @param start - Where the rectangle starts now
 * @param one - A place it could start at, or null if there is none
 * @param other - Another place it could start at, or null if there is none
 * @returns The nearer place, or null if there is neither
 */
function closer(start: number, one: TNullable<number>, other: TNullable<number>): TNullable<number> {
  if (one === null || other === null) {
    return one ?? other;
  }

  const lead = Math.abs(one - start) - Math.abs(other - start);

  if (lead === 0) {
    return Math.min(one, other);
  }

  return lead < 0 ? one : other;
}

/**
 * @description
 * Make the gap between two rectangles that follow one another on an axis
 *
 * @param axis - The axis the gap is measured along
 * @param before - The rectangle the gap starts at the end of
 * @param after - The rectangle the gap ends at the start of
 * @returns The gap, to be drawn in the middle of what the two rectangles share of the other axis
 */
function toGap(axis: TAxis, before: IRect, after: IRect): ISnapGap {
  const cross = getCrossAxis(axis);
  const start = Math.max(before[cross], after[cross]);
  const end = Math.min(before[cross] + getSize(before, cross), after[cross] + getSize(after, cross));

  return { axis, start: before[axis] + getSize(before, axis), end: after[axis], position: (start + end) / 2 };
}

/**
 * @description
 * Check if two gaps are as wide as each other, within the tolerance
 *
 * @param one - A gap
 * @param other - Another gap
 * @returns True if the gaps are as wide as each other, false otherwise
 */
function isAsWide(one: ISnapGap, other: ISnapGap): boolean {
  return Math.abs((one.end - one.start) - (other.end - other.start)) <= SNAP_TOLERANCE;
}

/**
 * @description
 * Read what a moved rectangle has beside it on an axis.
 * Its row is made of the neighbors that share a stretch of the other axis with it.
 * Neighbors of the row that touch or overlap on the axis make one block, and two blocks have a gap between them.
 * The rectangle is in the gap its center is in, after the neighbor that ends one block and before the one that starts the next.
 * It is in none when its center is over a block.
 *
 * @param axis - The axis the row runs along
 * @param neighbors - The neighbors, sorted by where they start on the axis
 * @param rect - The rectangle, where the pointer has it
 * @returns The gaps of the row, and the neighbors the rectangle is between
 */
function readRow(axis: TAxis, neighbors: ReadonlyArray<IRect>, rect: IRect): IRow {
  const cross = getCrossAxis(axis);
  const near = rect[cross];
  const far = near + getSize(rect, cross);
  const center = rect[axis] + getSize(rect, axis) / 2;
  const gaps: Array<ISnapGap> = [];
  let before: TNullable<IRect> = null;
  let after: TNullable<IRect> = null;
  let last: TNullable<IRect> = null;
  let reach = -Infinity;

  for (const neighbor of neighbors) {
    const start = neighbor[axis];
    const end = start + getSize(neighbor, axis);

    if (neighbor[cross] >= far || neighbor[cross] + getSize(neighbor, cross) <= near) {
      continue;
    }

    if (start > reach && reach < center && center < start) {
      before = last;
      after = neighbor;
    }
    else if (start > reach && last !== null) {
      gaps.push(toGap(axis, last, neighbor));
    }

    if (end > reach) {
      reach = end;
      last = neighbor;
    }
  }

  return { gaps, before: center > reach ? last : before, after };
}

/**
 * @description
 * Find where a moved rectangle starts on an axis once it is evenly spaced with its row.
 * It is evenly spaced where its gap with the neighbor before it, or with the one after it, is as wide as a gap of the row,
 * as long as it still fits between the two, and where its gaps with the two are as wide as each other.
 *
 * @param axis - The axis the rectangle snaps on
 * @param row - What the rectangle has beside it on the axis
 * @param rect - The rectangle, where the pointer has it
 * @param threshold - How near the rectangle has to be to where it is evenly spaced
 * @returns Where the rectangle starts once it is evenly spaced, the nearest place if there are several, or null if none is near
 */
function findSpacedStart(axis: TAxis, row: IRow, rect: IRect, threshold: number): TNullable<number> {
  const start = rect[axis];
  const size = getSize(rect, axis);
  const from = row.before === null ? -Infinity : row.before[axis] + getSize(row.before, axis);
  const to = row.after === null ? Infinity : row.after[axis];
  let nearest: TNullable<number> = null;

  for (const gap of row.gaps) {
    const width = gap.end - gap.start;

    if (row.before !== null && from + width + size <= to) {
      nearest = closer(start, nearest, from + width);
    }

    if (row.after !== null && to - width - size >= from) {
      nearest = closer(start, nearest, to - width - size);
    }
  }

  if (row.before !== null && row.after !== null && to - from > size) {
    nearest = closer(start, nearest, from + (to - from - size) / 2);
  }

  return nearest !== null && Math.abs(nearest - start) <= threshold ? nearest : null;
}

/**
 * @description
 * Find where a moved rectangle starts on an axis once it has snapped.
 * Its start, its center and its end each look for their nearest candidate, its row for where it is evenly spaced,
 * and the nearest of them all wins.
 * A rectangle within the tolerance of where it would go stays exactly where it is.
 * With nothing near, its start goes to the grid, if there is one.
 *
 * @param axis - The axis the rectangle snaps on
 * @param rect - The rectangle, where the pointer has it
 * @param targets - What the rectangle can snap to
 * @param row - What the rectangle has beside it on the axis
 * @param options - How near a candidate has to be, and the grid to fall back on
 * @returns Where the rectangle starts on the axis, which is where it started if it snaps to nothing
 */
function findStart(axis: TAxis, rect: IRect, targets: ISnapTargets, row: IRow, options: ISnapOptions): number {
  const start = rect[axis];
  const size = getSize(rect, axis);
  const candidates = targets.candidates[axis];
  const atStart = findNearest(candidates, start, 0, options.threshold);
  const atCenter = findNearest(candidates, start, size / 2, options.threshold);
  const atEnd = findNearest(candidates, start, size, options.threshold);
  const aligned = closer(start, closer(start, atStart, atCenter), atEnd);
  const nearest = closer(start, aligned, findSpacedStart(axis, row, rect, options.threshold));

  if (nearest !== null) {
    return Math.abs(nearest - start) <= SNAP_TOLERANCE ? start : nearest;
  }

  return isDefined(options.grid) ? snapToGrid(start, options.grid.size[axis], options.grid.origin[axis]) : start;
}

/**
 * @description
 * Add the lines to draw for one line of a rectangle: one for every candidate it lies on, within the tolerance.
 * Each is the candidate, stretched to reach the rectangle on the other axis.
 *
 * @param candidates - The candidates of one axis, sorted by position
 * @param position - Where the line of the rectangle is on the axis
 * @param start - Where the rectangle starts on the other axis
 * @param end - Where the rectangle ends on the other axis
 * @param from - The index of the first candidate that has not given a line yet, so that none gives two
 * @param lines - The lines found so far, which the new ones are added to
 * @returns The index of the first candidate that has not given a line yet
 */
function collectLines(candidates: ReadonlyArray<ISnapCandidate>, position: number, start: number, end: number, from: number, lines: Array<ISnapLine>): number {
  let index = Math.max(from, findIndex(candidates, position - SNAP_TOLERANCE));

  for (let candidate = candidates[index]; candidate !== undefined && candidate.position <= position + SNAP_TOLERANCE; candidate = candidates[++index]) {
    lines.push({
      ...candidate,
      start: candidate.start === null ? start : Math.min(candidate.start, start),
      end: candidate.end === null ? end : Math.max(candidate.end, end),
    });
  }

  return index;
}

/**
 * @description
 * Add the lines to draw for a moved rectangle on one axis: those its start, its center and its end lie on
 *
 * @param axis - The axis the lines are on
 * @param rect - The rectangle, where it ends up
 * @param candidates - The candidates of the axis, sorted by position
 * @param lines - The lines found so far, which the new ones are added to
 */
function collectMoveLines(axis: TAxis, rect: IRect, candidates: ReadonlyArray<ISnapCandidate>, lines: Array<ISnapLine>): void {
  const cross = getCrossAxis(axis);
  const start = rect[cross];
  const end = start + getSize(rect, cross);
  const size = getSize(rect, axis);
  const afterStart = collectLines(candidates, rect[axis], start, end, 0, lines);
  const afterCenter = collectLines(candidates, rect[axis] + size / 2, start, end, afterStart, lines);

  collectLines(candidates, rect[axis] + size, start, end, afterCenter, lines);
}

/**
 * @description
 * Add the gaps to draw for a moved rectangle on one axis, when it is evenly spaced where it ends up:
 * each gap it has with a neighbor that another gap is as wide as, then the gaps of its row that are as wide.
 *
 * @param axis - The axis the gaps are on
 * @param row - What the rectangle has beside it on the axis
 * @param rect - The rectangle, where it ends up
 * @param gaps - The gaps found so far, which the new ones are added to
 */
function collectGaps(axis: TAxis, row: IRow, rect: IRect, gaps: Array<ISnapGap>): void {
  const own = [
    ...(row.before === null ? [] : [toGap(axis, row.before, rect)]),
    ...(row.after === null ? [] : [toGap(axis, rect, row.after)]),
  ].filter(gap => gap.end > gap.start);
  const even = own.filter(gap => [...own, ...row.gaps].some(other => other !== gap && isAsWide(other, gap)));

  gaps.push(...even, ...row.gaps.filter(gap => even.some(other => isAsWide(other, gap))));
}

/**
 * @description
 * Snap a rectangle that is being moved.
 * On each axis, on its own, the rectangle goes to the nearest place within the threshold where its start, its center
 * or its end lies on a candidate, or where it is evenly spaced with its neighbors. Of two places as near as each other,
 * the one toward the start of the axis wins: the one on the left, or the upper one.
 *
 * It is evenly spaced with the neighbors that share a stretch of the other axis with it: where its gap with the one before it,
 * or with the one after it, is as wide as a gap between two of them that follow one another, or where its gaps with the two
 * are as wide as each other. Those neighbors are read where the pointer has the rectangle.
 *
 * Candidates and neighbors win over the grid: only on an axis where nothing is within the threshold does the rectangle go
 * to the grid, by its left side or its top, however far the nearest line of the grid is.
 *
 * A line is given for every candidate the rectangle lies on where it ends up, and a gap for every gap it is evenly spaced with,
 * whether it had to move there or not.
 *
 * @param rect - The rectangle, where the pointer has it
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be, and the grid to fall back on
 * @returns Where the rectangle ends up, how far the snap took it, and the lines and the gaps to draw
 */
export function snapMove(rect: IRect, targets: ISnapTargets, options: ISnapOptions): ISnapResult {
  const across = readRow(EAxis.X, targets.neighbors.x, rect);
  const down = readRow(EAxis.Y, targets.neighbors.y, rect);
  const x = findStart(EAxis.X, rect, targets, across, options);
  const y = findStart(EAxis.Y, rect, targets, down, options);
  const snapped: IRect = { x, y, width: rect.width, height: rect.height };
  const lines: Array<ISnapLine> = [];
  const gaps: Array<ISnapGap> = [];

  collectMoveLines(EAxis.X, snapped, targets.candidates.x, lines);
  collectMoveLines(EAxis.Y, snapped, targets.candidates.y, lines);
  collectGaps(EAxis.X, across, snapped, gaps);
  collectGaps(EAxis.Y, down, snapped, gaps);

  return { rect: snapped, delta: { x: x - rect.x, y: y - rect.y }, lines, gaps };
}
