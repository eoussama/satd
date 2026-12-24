import type { TNullable } from "@eoussama/core";

import type { TAxis } from "../enums/index.ts";
import type { IRect, ISnapCandidate, ISnapLine, ISnapOptions, ISnapResult, ISnapTargets } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { SNAP_TOLERANCE } from "../consts/index.ts";
import { EAxis } from "../enums/index.ts";
import { getCrossAxis } from "./axis.helper.ts";
import { snapToGrid } from "./grid.helper.ts";
import { getSize } from "./rect.helper.ts";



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
 * Find where a moved rectangle starts on an axis once it has snapped.
 * Its start, its center and its end each look for their nearest candidate, and the nearest of the three wins.
 * A rectangle within the tolerance of where it would go stays exactly where it is.
 * With no candidate near, its start goes to the grid, if there is one.
 *
 * @param axis - The axis the rectangle snaps on
 * @param rect - The rectangle, where the pointer has it
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be, and the grid to fall back on
 * @returns Where the rectangle starts on the axis, which is where it started if it snaps to nothing
 */
function findStart(axis: TAxis, rect: IRect, targets: ISnapTargets, options: ISnapOptions): number {
  const start = rect[axis];
  const size = getSize(rect, axis);
  const candidates = targets.candidates[axis];
  const atStart = findNearest(candidates, start, 0, options.threshold);
  const atCenter = findNearest(candidates, start, size / 2, options.threshold);
  const atEnd = findNearest(candidates, start, size, options.threshold);
  const nearest = closer(start, closer(start, atStart, atCenter), atEnd);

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
 * Snap a rectangle that is being moved.
 * On each axis, on its own, the rectangle goes to the nearest candidate that its start, its center or its end
 * is within the threshold of. Of two candidates as near as each other, the one toward the start of the axis wins:
 * the one on the left, or the upper one.
 * Candidates win over the grid: only on an axis where none is within the threshold does the rectangle go to the grid,
 * by its left side or its top, however far the nearest line of the grid is.
 * A line is given for every candidate the rectangle lies on where it ends up, whether it had to move there or not.
 *
 * @param rect - The rectangle, where the pointer has it
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be, and the grid to fall back on
 * @returns Where the rectangle ends up, how far the snap took it, and the lines to draw
 */
export function snapMove(rect: IRect, targets: ISnapTargets, options: ISnapOptions): ISnapResult {
  const x = findStart(EAxis.X, rect, targets, options);
  const y = findStart(EAxis.Y, rect, targets, options);
  const snapped: IRect = { x, y, width: rect.width, height: rect.height };
  const lines: Array<ISnapLine> = [];

  collectMoveLines(EAxis.X, snapped, targets.candidates.x, lines);
  collectMoveLines(EAxis.Y, snapped, targets.candidates.y, lines);

  return { rect: snapped, delta: { x: x - rect.x, y: y - rect.y }, lines };
}
