import type { TNullable } from "@eoussama/core";

import type { TAxis, TSnapSource } from "../enums/index.ts";
import type { IGuide, IRect, ISnapCandidate } from "../types/index.ts";

import { EAxis, ESnapSource } from "../enums/index.ts";
import { getCrossAxis } from "./axis.helper.ts";
import { getSize } from "./rect.helper.ts";



/**
 * @description
 * Make the candidates a rectangle gives on one axis: where it starts, its center and where it ends.
 * A rectangle without a size on the axis has all three in one place, and gives one.
 *
 * @param rect - The rectangle the candidates come from
 * @param axis - The axis the candidates are on
 * @param source - What the rectangle is
 * @param id - The id of the rectangle, or null if it has none
 * @returns The candidates, from the start of the axis to its end
 */
function toAxisCandidates(rect: IRect, axis: TAxis, source: TSnapSource, id: TNullable<string>): Array<ISnapCandidate> {
  const cross = getCrossAxis(axis);
  const size = getSize(rect, axis);
  const positions = size === 0 ? [rect[axis]] : [rect[axis], rect[axis] + size / 2, rect[axis] + size];

  return positions.map(position => ({ axis, position, start: rect[cross], end: rect[cross] + getSize(rect, cross), source, id }));
}

/**
 * @description
 * Make the candidates another rectangle gives: its left, center and right, then its top, middle and bottom.
 * Each spans the rectangle on the other axis, so that a line drawn for it reaches the rectangle.
 *
 * @param rect - The rectangle to snap to
 * @param id - What tells the rectangle from the others, which its candidates remember
 * @returns The candidates of the rectangle
 */
export function toRectCandidates(rect: IRect, id: string): Array<ISnapCandidate> {
  return [...toAxisCandidates(rect, EAxis.X, ESnapSource.RECT, id), ...toAxisCandidates(rect, EAxis.Y, ESnapSource.RECT, id)];
}

/**
 * @description
 * Make the candidates a frame gives, such as the game's screen: its left edge, center and right edge, then its top edge, middle and bottom edge
 *
 * @param frame - The frame to snap to
 * @returns The candidates of the frame
 */
export function toFrameCandidates(frame: IRect): Array<ISnapCandidate> {
  return [...toAxisCandidates(frame, EAxis.X, ESnapSource.FRAME, null), ...toAxisCandidates(frame, EAxis.Y, ESnapSource.FRAME, null)];
}

/**
 * @description
 * Make the candidates guides give, one for each, in the order given
 *
 * @param guides - The guides to snap to
 * @returns The candidates of the guides
 */
export function toGuideCandidates(guides: ReadonlyArray<IGuide>): Array<ISnapCandidate> {
  return guides.map(guide => ({ axis: guide.axis, position: guide.position, start: null, end: null, source: ESnapSource.GUIDE, id: guide.id }));
}
