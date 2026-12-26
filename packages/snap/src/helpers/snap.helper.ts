import type { TNullable } from "@eoussama/core";

import type { TAxis, THandle } from "../enums/index.ts";
import type { IAxisRect, IPoint, IRect, ISnapCandidate, ISnapGap, ISnapLine, ISnapOptions, ISnapResizeOptions, ISnapResult, ISnapTargets } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { HANDLE_SIDES, SNAP_TOLERANCE } from "../consts/index.ts";
import { EAxis, ESnapSource } from "../enums/index.ts";
import { getCrossAxis } from "./axis.helper.ts";
import { snapToGrid } from "./grid.helper.ts";
import { getEnd, getSize, getStart, toAxisRect } from "./rect.helper.ts";
import { resizeRect } from "./resize.helper.ts";



/**
 * @description
 * A rectangle as one axis sees it: where it starts, and its size
 */
type TSpan = readonly [start: number, size: number];

/**
 * @description
 * The room a dragged edge has on its axis: the place it has to stay after, and the place it has to stay before
 */
type TRoom = readonly [floor: number, ceiling: number];

/**
 * @description
 * A place something can snap to on an axis
 */
interface ISnapPlace {

  /**
   * @description
   * Where it is
   */
  readonly at: number;

  /**
   * @description
   * Whether a guide has it there. The user laid it down to be snapped to, so it goes before whatever else is as near.
   */
  readonly isGuide: boolean;
}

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
  readonly before: TNullable<IAxisRect>;

  /**
   * @description
   * The neighbor the rectangle comes before, or null if it comes before none or is over one
   */
  readonly after: TNullable<IAxisRect>;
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
 * Check if a guide is at the place of a candidate, within the tolerance: the candidate itself, or one of those beside it
 *
 * @param candidates - The candidates of one axis, sorted by position
 * @param index - The index of the candidate
 * @returns True if there is one, false otherwise
 */
function isOnGuide(candidates: ReadonlyArray<ISnapCandidate>, index: number): boolean {
  const position = candidates[index]!.position;
  const from = findIndex(candidates, position - SNAP_TOLERANCE);

  for (let candidate = candidates[from], next = from + 1; candidate !== undefined && candidate.position <= position + SNAP_TOLERANCE; candidate = candidates[next++]) {
    if (candidate.source === ESnapSource.GUIDE) {
      return true;
    }
  }

  return false;
}

/**
 * @description
 * Find the candidate nearest to one line of a rectangle, and where the rectangle starts once that line is on it.
 * Only a candidate within the threshold counts, and only one after the floor and before the ceiling,
 * which keep a dragged edge on its side of the edge across from it. A candidate the line is on already always counts.
 * Of a candidate before the line and one after it, as near as each other, the one a guide is at wins, and the one before when that is both or neither.
 * Two are as near as each other when how far they are differs by no more than the tolerance, so that the noise of floats picks neither.
 *
 * @param candidates - The candidates of one axis, sorted by position
 * @param start - Where the rectangle starts on the axis
 * @param offset - How far after its start the line of the rectangle is
 * @param threshold - How near a candidate has to be
 * @param floor - The place a candidate has to be after
 * @param ceiling - The place a candidate has to be before
 * @returns Where the rectangle starts once its line is on the nearest candidate, or null if none is near
 */
function findNearest(candidates: ReadonlyArray<ISnapCandidate>, start: number, offset: number, threshold: number, floor: number = -Infinity, ceiling: number = Infinity): TNullable<ISnapPlace> {
  const line = start + offset;
  const index = findIndex(candidates, line);
  const before = index > 0 ? candidates[index - 1] : undefined;
  const after = candidates[index];
  const isBeforeNear = before !== undefined && before.position > floor && line - before.position <= threshold;
  const isAfterNear = after !== undefined && (after.position < ceiling || after.position === line) && after.position - line <= threshold;
  const first = isBeforeNear ? { at: before.position - offset, isGuide: isOnGuide(candidates, index - 1) } : null;
  const second = isAfterNear ? { at: after.position - offset, isGuide: isOnGuide(candidates, index) } : null;

  return closer(start, first, second);
}

/**
 * @description
 * Pick, of two places a rectangle could start at, the one nearer to where it starts now.
 * Of two as near as each other, the one of a guide wins, and the one toward the start of the axis when both are or neither is.
 * Two are as near as each other when how far they are differs by no more than the tolerance, so that the noise of floats picks neither.
 *
 * @param start - Where the rectangle starts now
 * @param one - A place it could start at, or null if there is none
 * @param other - Another place it could start at, or null if there is none
 * @returns The nearer place, or null if there is neither
 */
function closer(start: number, one: TNullable<ISnapPlace>, other: TNullable<ISnapPlace>): TNullable<ISnapPlace> {
  if (one === null || other === null) {
    return one ?? other;
  }

  const lead = Math.abs(one.at - start) - Math.abs(other.at - start);

  if (Math.abs(lead) > SNAP_TOLERANCE) {
    return lead < 0 ? one : other;
  }

  if (one.isGuide !== other.isGuide) {
    return one.isGuide ? one : other;
  }

  return one.at <= other.at ? one : other;
}

/**
 * @description
 * Make the gap between two rectangles that follow one another on an axis
 *
 * @param axis - The axis the gap is measured along
 * @param before - The rectangle the gap starts at the end of, as the axis sees it
 * @param after - The rectangle the gap ends at the start of, as the axis sees it
 * @returns The gap, to be drawn in the middle of what the two rectangles share of the other axis
 */
function toGap(axis: TAxis, before: IAxisRect, after: IAxisRect): ISnapGap {
  const start = Math.max(before.crossStart, after.crossStart);
  const end = Math.min(before.crossEnd, after.crossEnd);

  return { axis, start: before.end, end: after.start, position: (start + end) / 2 };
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
 * @param neighbors - The neighbors as the axis sees them, sorted by where they start on it
 * @param rect - The rectangle, where the pointer has it
 * @returns The gaps of the row, and the neighbors the rectangle is between
 */
function readRow(axis: TAxis, neighbors: ReadonlyArray<IAxisRect>, rect: IRect): IRow {
  const cross = getCrossAxis(axis);
  const near = getStart(rect, cross);
  const far = getEnd(rect, cross);
  const center = getStart(rect, axis) + getSize(rect, axis) / 2;
  const gaps: Array<ISnapGap> = [];
  let before: TNullable<IAxisRect> = null;
  let after: TNullable<IAxisRect> = null;
  let last: TNullable<IAxisRect> = null;
  let reach = -Infinity;

  for (const neighbor of neighbors) {
    if (neighbor.crossStart >= far || neighbor.crossEnd <= near) {
      continue;
    }

    if (neighbor.start > reach && reach < center && center < neighbor.start) {
      before = last;
      after = neighbor;
    }
    else if (neighbor.start > reach && last !== null) {
      gaps.push(toGap(axis, last, neighbor));
    }

    if (neighbor.end > reach) {
      reach = neighbor.end;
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
function findSpacedStart(axis: TAxis, row: IRow, rect: IRect, threshold: number): TNullable<ISnapPlace> {
  const start = getStart(rect, axis);
  const size = getSize(rect, axis);
  const from = row.before === null ? -Infinity : row.before.end;
  const to = row.after === null ? Infinity : row.after.start;
  const toPlace = (at: number): ISnapPlace => ({ at, isGuide: false });
  let nearest: TNullable<ISnapPlace> = null;

  for (const gap of row.gaps) {
    const width = gap.end - gap.start;

    if (row.before !== null && from + width + size <= to) {
      nearest = closer(start, nearest, toPlace(from + width));
    }

    if (row.after !== null && to - width - size >= from) {
      nearest = closer(start, nearest, toPlace(to - width - size));
    }
  }

  if (row.before !== null && row.after !== null && to - from > size) {
    nearest = closer(start, nearest, toPlace(from + (to - from - size) / 2));
  }

  return nearest !== null && Math.abs(nearest.at - start) <= threshold ? nearest : null;
}

/**
 * @description
 * Find where a moved rectangle starts on an axis once it has snapped.
 * Its start, its center and its end each look for their nearest candidate, its row for where it is evenly spaced,
 * and the nearest of them all wins, a guide before anything else that is as near.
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
  const start = getStart(rect, axis);
  const size = getSize(rect, axis);
  const candidates = targets.candidates[axis];
  const atStart = findNearest(candidates, start, 0, options.threshold);
  const atCenter = findNearest(candidates, start, size / 2, options.threshold);
  const atEnd = findNearest(candidates, start, size, options.threshold);
  const aligned = closer(start, closer(start, atStart, atCenter), atEnd);
  const nearest = closer(start, aligned, findSpacedStart(axis, row, rect, options.threshold));

  if (nearest !== null) {
    return Math.abs(nearest.at - start) <= SNAP_TOLERANCE ? start : nearest.at;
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
  const start = getStart(rect, cross);
  const end = getEnd(rect, cross);
  const afterStart = collectLines(candidates, getStart(rect, axis), start, end, 0, lines);
  const afterCenter = collectLines(candidates, getStart(rect, axis) + getSize(rect, axis) / 2, start, end, afterStart, lines);

  collectLines(candidates, getEnd(rect, axis), start, end, afterCenter, lines);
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
  const moved = toAxisRect(rect, axis);
  const own = [
    ...(row.before === null ? [] : [toGap(axis, row.before, moved)]),
    ...(row.after === null ? [] : [toGap(axis, moved, row.after)]),
  ].filter(gap => gap.end > gap.start);
  const even = own.filter(gap => own.some(other => other !== gap && isAsWide(other, gap)) || row.gaps.some(other => isAsWide(other, gap)));

  gaps.push(...even, ...row.gaps.filter(gap => even.some(other => isAsWide(other, gap))));
}

/**
 * @description
 * Snap a rectangle that is being moved.
 * On each axis, on its own, the rectangle goes to the nearest place within the threshold where its start, its center
 * or its end lies on a candidate, or where it is evenly spaced with its neighbors. Of two places as near as each other
 * that of a guide wins, which the user laid down for this. Otherwise the one toward the start of the axis does:
 * the one on the left, or the upper one.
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

/**
 * @description
 * Read where the edge a handle drags on an axis is
 *
 * @param rect - The rectangle the edge is of
 * @param axis - The axis the edge is on
 * @param side - The edge the handle drags: -1 for the one the rectangle starts with, 1 for the one it ends with
 * @returns Where the edge is on the axis
 */
function getEdge(rect: IRect, axis: TAxis, side: number): number {
  return side < 0 ? getStart(rect, axis) : getEnd(rect, axis);
}

/**
 * @description
 * Find the room the edge a handle drags on an axis has: the places on its side of the edge across from it.
 * The edge a rectangle ends with comes after the one it starts with, and has the places after it.
 * In a rectangle dragged through itself, whose size is negative, the two have traded places, and each keeps the side it is on.
 * In a rectangle without a size the two are in one place, and each has the room it would have if the rectangle had a size.
 *
 * @param rect - The rectangle the edge is of
 * @param axis - The axis the edge is on
 * @param side - The edge the handle drags: -1 for the one the rectangle starts with, 1 for the one it ends with
 * @returns The place the edge has to stay after, and the place it has to stay before
 */
function getRoom(rect: IRect, axis: TAxis, side: number): TRoom {
  const size = getSize(rect, axis);
  const across = getEdge(rect, axis, -side);

  return (size === 0 ? side > 0 : side * size > 0) ? [across, Infinity] : [-Infinity, across];
}

/**
 * @description
 * Find the candidate the edge a handle drags on an axis snaps to: the nearest one within the threshold
 * that keeps the edge on its side of the edge across from it, so that the rectangle keeps a size.
 * An edge within the tolerance of the candidate stays exactly where it is.
 *
 * @param axis - The axis the edge is on
 * @param rect - The rectangle, as the pointer has resized it
 * @param side - The edge the handle drags, or 0 if it drags none on the axis
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be
 * @returns Where the edge goes, or null if it has no candidate to snap to
 */
function findEdge(axis: TAxis, rect: IRect, side: number, targets: ISnapTargets, options: ISnapOptions): TNullable<ISnapPlace> {
  if (side === 0) {
    return null;
  }

  const edge = getEdge(rect, axis, side);
  const [floor, ceiling] = getRoom(rect, axis, side);
  const nearest = findNearest(targets.candidates[axis], edge, 0, options.threshold, floor, ceiling);

  return nearest !== null && Math.abs(nearest.at - edge) <= SNAP_TOLERANCE ? { ...nearest, at: edge } : nearest;
}

/**
 * @description
 * Find the line of the grid the edge a handle drags on an axis goes to: the nearest one,
 * as long as it keeps the edge on its side of the edge across from it
 *
 * @param axis - The axis the edge is on
 * @param rect - The rectangle, as the pointer has resized it
 * @param side - The edge the handle drags, or 0 if it drags none on the axis
 * @param options - The grid, if there is one
 * @returns Where the edge goes, or null if it has no line of the grid to go to
 */
function findGridEdge(axis: TAxis, rect: IRect, side: number, options: ISnapOptions): TNullable<ISnapPlace> {
  if (side === 0 || !isDefined(options.grid)) {
    return null;
  }

  const edge = snapToGrid(getEdge(rect, axis, side), options.grid.size[axis], options.grid.origin[axis]);
  const [floor, ceiling] = getRoom(rect, axis, side);

  return edge > floor && edge < ceiling ? { at: edge, isGuide: false } : null;
}

/**
 * @description
 * Move the edge a handle drags on an axis, leaving the edge across from it where it is
 *
 * @param rect - The rectangle the edge is of
 * @param axis - The axis the edge is on
 * @param side - The edge the handle drags
 * @param edge - Where the edge goes, or null if it stays
 * @returns Where the rectangle starts on the axis and its size, once the edge has moved
 */
function moveEdge(rect: IRect, axis: TAxis, side: number, edge: TNullable<ISnapPlace>): TSpan {
  const start = getStart(rect, axis);
  const size = getSize(rect, axis);

  if (edge === null) {
    return [start, size];
  }

  return side < 0 ? [edge.at, size + (start - edge.at)] : [start, size + (edge.at - (start + size))];
}

/**
 * @description
 * Measure how far a handle goes when the edge it drags on an axis leads and the ratio is kept.
 * A handle on a side goes as far as that edge.
 * A handle on a corner goes as far as the farther of its two edges, the other of which follows by the ratio.
 *
 * @param rect - The rectangle the handle is of
 * @param sides - The edge the handle drags on each axis
 * @param lead - The axis of the edge that leads
 * @param edge - Where the edge that leads goes, or null if it has nowhere to go
 * @returns How far the handle goes, which is without end when the edge has nowhere to go
 */
function getTravel(rect: IRect, sides: IPoint, lead: TAxis, edge: TNullable<ISnapPlace>): number {
  if (edge === null) {
    return Infinity;
  }

  const follower = getCrossAxis(lead);
  const reach = Math.abs(edge.at - getEdge(rect, lead, sides[lead]));

  return sides[follower] === 0 ? reach : Math.max(reach, Math.abs(reach * getSize(rect, follower) / getSize(rect, lead)));
}

/**
 * @description
 * Find the candidate the edge a handle drags on an axis leads to when the ratio is kept:
 * the one it would snap to on its own, unless that takes the handle further than the threshold,
 * as the edge that follows goes further than the one that leads in a rectangle longer on its axis.
 *
 * @param axis - The axis the edge is on
 * @param rect - The rectangle, as the pointer has resized it
 * @param sides - The edge the handle drags on each axis
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be
 * @returns Where the edge goes, or null if it has no candidate to lead to
 */
function findLeadEdge(axis: TAxis, rect: IRect, sides: IPoint, targets: ISnapTargets, options: ISnapOptions): TNullable<ISnapPlace> {
  const edge = findEdge(axis, rect, sides[axis], targets, options);

  return getTravel(rect, sides, axis, edge) <= options.threshold ? edge : null;
}

/**
 * @description
 * Snap a resized rectangle whose edges are free of each other: each to a candidate if one is near,
 * otherwise to the grid if there is one
 *
 * @param rect - The rectangle, as the pointer has resized it
 * @param sides - The edge the handle drags on each axis
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be, and the grid to fall back on
 * @returns The rectangle as it ends up
 */
function resizeFree(rect: IRect, sides: IPoint, targets: ISnapTargets, options: ISnapOptions): IRect {
  const [x, width] = moveEdge(rect, EAxis.X, sides.x, findEdge(EAxis.X, rect, sides.x, targets, options) ?? findGridEdge(EAxis.X, rect, sides.x, options));
  const [y, height] = moveEdge(rect, EAxis.Y, sides.y, findEdge(EAxis.Y, rect, sides.y, targets, options) ?? findGridEdge(EAxis.Y, rect, sides.y, options));

  return { x, y, width, height };
}

/**
 * @description
 * Snap a resized rectangle that keeps its ratio.
 * One edge leads and snaps, and the other axis follows it by the ratio, without snapping,
 * the way it follows when the pointer resizes the rectangle: it is resizeRect that makes it follow.
 * The edges look at the candidates first, and at the grid only when neither has a candidate near.
 * A candidate is near only if the handle goes no further than the threshold on either axis to bring the edge onto it.
 * Of two edges with somewhere to go, the one that takes the handle the less far leads.
 * When they take it as far, within the tolerance, the one that goes to a guide does, and the one of the x axis when both do or neither does.
 *
 * @param rect - The rectangle, as the pointer has resized it
 * @param handle - The handle the rectangle is resized by
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be, and the grid to fall back on
 * @returns The rectangle as it ends up
 */
function resizeLocked(rect: IRect, handle: THandle, targets: ISnapTargets, options: ISnapOptions): IRect {
  const sides = HANDLE_SIDES[handle];
  const snapped = { x: findLeadEdge(EAxis.X, rect, sides, targets, options), y: findLeadEdge(EAxis.Y, rect, sides, targets, options) };
  const edges = snapped.x === null && snapped.y === null
    ? { x: findGridEdge(EAxis.X, rect, sides.x, options), y: findGridEdge(EAxis.Y, rect, sides.y, options) }
    : snapped;
  const further = getTravel(rect, sides, EAxis.Y, edges.y) - getTravel(rect, sides, EAxis.X, edges.x);
  const isGuideAlone = edges.y?.isGuide === true && edges.x?.isGuide !== true;
  const lead = further < -SNAP_TOLERANCE || (further <= SNAP_TOLERANCE && isGuideAlone) ? EAxis.Y : EAxis.X;
  const [start, size] = moveEdge(rect, lead, sides[lead], edges[lead]);

  // The edge that leads is where the snap put it. The other axis is the one of the rectangle a pointer makes
  // by dragging that edge as far along its own axis and no way along the other, which leaves the edge to lead there too.
  const travel = sides[lead] * (size - getSize(rect, lead));
  const followed = resizeRect(rect, handle, lead === EAxis.X ? { x: travel, y: 0 } : { x: 0, y: travel }, { keepRatio: true });

  return lead === EAxis.X
    ? { x: start, y: followed.y, width: size, height: followed.height }
    : { x: followed.x, y: start, width: followed.width, height: size };
}

/**
 * @description
 * Add the lines to draw for a resized rectangle on one axis: those the edge its handle drags lies on
 *
 * @param axis - The axis the lines are on
 * @param rect - The rectangle, as it ends up
 * @param side - The edge the handle drags, or 0 if it drags none on the axis
 * @param candidates - The candidates of the axis, sorted by position
 * @param lines - The lines found so far, which the new ones are added to
 */
function collectEdgeLines(axis: TAxis, rect: IRect, side: number, candidates: ReadonlyArray<ISnapCandidate>, lines: Array<ISnapLine>): void {
  const cross = getCrossAxis(axis);
  const start = getStart(rect, cross);
  const end = getEnd(rect, cross);

  // A rectangle dragged through itself ends before it starts.
  if (side !== 0) {
    collectLines(candidates, getEdge(rect, axis, side), Math.min(start, end), Math.max(start, end), 0, lines);
  }
}

/**
 * @description
 * Snap a rectangle that is being resized by one of its handles.
 * Only the edges the handle drags snap: one for a handle on a side, two for a handle on a corner.
 * Each goes, on its own, to the nearest candidate within the threshold. Of two as near it is the one of a guide,
 * and otherwise the one toward the start of the axis.
 * An edge never snaps onto the edge across from it or past it, so the rectangle keeps a size.
 * A rectangle dragged through itself comes with a negative width or height, and stays so: its edges have traded places,
 * and the dragged one keeps the side of the other it was dragged to.
 *
 * Candidates win over the grid: only an edge with none within the threshold goes to the grid, to its nearest line.
 *
 * With its ratio kept, a rectangle that has a width and a height snaps by one edge only, and its other axis follows by the ratio.
 * A corner goes no further than the threshold on either axis: an edge it drags does not snap where the edge that follows
 * would have to go further than that. Of the two edges a corner drags, the one that takes the corner the less far leads,
 * a candidate before the grid. When they take it as far the one that goes to a guide leads, and otherwise the one of the x axis.
 * The other edge the corner drags follows.
 * For a handle on a side, both edges of the other axis follow by as much, which leaves the rectangle centered on that axis.
 *
 * A line is given for every candidate a dragged edge lies on where it ends up, whether it had to move there or not.
 * The centers of the rectangle and the edges its handle does not drag give none.
 *
 * @param rect - The rectangle, as the pointer has resized it
 * @param handle - The handle the rectangle is resized by
 * @param targets - What the rectangle can snap to
 * @param options - How near a candidate has to be, the grid to fall back on, and whether the ratio is kept
 * @returns The rectangle as it ends up, how far the snap took the edges its handle drags, and the lines to draw
 */
export function snapResize(rect: IRect, handle: THandle, targets: ISnapTargets, options: ISnapResizeOptions): ISnapResult {
  const sides = HANDLE_SIDES[handle];
  const isLocked = options.keepRatio === true && rect.width !== 0 && rect.height !== 0;
  const snapped = isLocked ? resizeLocked(rect, handle, targets, options) : resizeFree(rect, sides, targets, options);
  const lines: Array<ISnapLine> = [];

  collectEdgeLines(EAxis.X, snapped, sides.x, targets.candidates.x, lines);
  collectEdgeLines(EAxis.Y, snapped, sides.y, targets.candidates.y, lines);

  return {
    rect: snapped,
    delta: {
      x: sides.x === 0 ? 0 : getEdge(snapped, EAxis.X, sides.x) - getEdge(rect, EAxis.X, sides.x),
      y: sides.y === 0 ? 0 : getEdge(snapped, EAxis.Y, sides.y) - getEdge(rect, EAxis.Y, sides.y),
    },
    lines,
    gaps: [],
  };
}
