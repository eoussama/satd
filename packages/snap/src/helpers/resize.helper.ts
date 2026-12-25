import type { TAxis, THandle } from "../enums/index.ts";
import type { IPoint, IRect, IResizeOptions } from "../types/index.ts";

import { HANDLE_SIDES } from "../consts/index.ts";
import { EAxis } from "../enums/index.ts";
import { getCrossAxis } from "./axis.helper.ts";
import { getSize, getStart } from "./rect.helper.ts";



/**
 * @description
 * A rectangle as one axis sees it: where it starts, and its size
 */
type TSpan = readonly [start: number, size: number];

/**
 * @description
 * Move the edge a handle drags on an axis, leaving the edge across from it where it is
 *
 * @param rect - The rectangle the edge is of
 * @param axis - The axis the edge is on
 * @param side - The edge the handle drags: -1 for the one the rectangle starts with, 1 for the one it ends with, 0 for neither
 * @param distance - How far the edge goes along the axis
 * @returns Where the rectangle starts on the axis and its size, once the edge has moved
 */
function dragSpan(rect: IRect, axis: TAxis, side: number, distance: number): TSpan {
  const start = getStart(rect, axis);
  const size = getSize(rect, axis);

  if (side === 0) {
    return [start, size];
  }

  return side < 0 ? [start + distance, size - distance] : [start, size + distance];
}

/**
 * @description
 * Grow a rectangle on one axis, which is how an axis follows the other when a resized rectangle keeps its ratio.
 * The edge a handle drags on the axis moves by all of the growth, and the edge across from it stays where it is.
 * When the handle drags neither, both edges move by half of it, which leaves the center where it is.
 *
 * @param rect - The rectangle to grow
 * @param axis - The axis to grow it on
 * @param side - The edge that moves: -1 for the one the rectangle starts with, 1 for the one it ends with, 0 for both
 * @param growth - How much larger the rectangle becomes on the axis, which is negative when it shrinks
 * @returns The rectangle, grown on the axis and as it was on the other
 */
export function growRect(rect: IRect, axis: TAxis, side: number, growth: number): IRect {
  const start = getStart(rect, axis) - growth * (1 - side) / 2;
  const size = getSize(rect, axis) + growth;

  return axis === EAxis.X
    ? { x: start, y: rect.y, width: size, height: rect.height }
    : { x: rect.x, y: start, width: rect.width, height: size };
}

/**
 * @description
 * Find the axis whose edge leads when a rectangle is resized with its ratio kept: the one the pointer makes
 * the rectangle the larger on for the size it has there, and the x axis when it does as much on both.
 * A handle on a side makes it larger on one axis alone, which is the one that leads.
 *
 * @param rect - The rectangle, which has a width and a height
 * @param growth - How much larger the pointer makes the rectangle on each axis, which is nothing on an axis the handle drags no edge of
 * @returns The axis of the edge that leads
 */
function findLead(rect: IRect, growth: IPoint): TAxis {
  return Math.abs(growth.y * rect.width) > Math.abs(growth.x * rect.height) ? EAxis.Y : EAxis.X;
}

/**
 * @description
 * Resize a rectangle by one of its handles, as far as the pointer has dragged the handle.
 * The edges the handle drags follow the pointer, each along its own axis, and the edges across from them stay
 * where they are. A handle on a side drags one edge, and how far the pointer goes along that edge does not matter.
 * An edge dragged past the one across from it leaves a negative width or height, which snapResize takes as it is.
 *
 * With its ratio kept, a rectangle that has a width and a height follows the pointer by one edge, and its other
 * axis follows that edge by the ratio. A handle on a side leads with the edge it drags, and both edges of the
 * other axis move by as much, which leaves the rectangle centered on that axis. A handle on a corner leads with
 * the edge the pointer takes the further for the size of the rectangle on its axis, the one of the x axis when
 * both go as far, and the other edge it drags follows, which leaves the corner across where it is.
 *
 * It is the resize snapResize keeps to: the handles drag the same edges, and what snapResize makes of a rectangle
 * is what this makes of it for the same handle, the delta the snap reports and the ratio kept or not,
 * up to what floats round off. Without the ratio kept that is the last digits of a coordinate.
 * With it kept, the axis that follows goes as far as the edge that leads times the ratio of the two sides,
 * and what is rounded off that edge is multiplied by the same ratio: it is some 1e-13 of a unit for a rectangle
 * a few hundred units from the origin, times how many times longer the rectangle is on the axis that follows.
 * That is far below a millionth of a unit for any rectangle a design holds, and about a hundred-thousandth
 * of a unit for one a hundred million times longer than it is wide.
 * So a rectangle resized here and then snapped is still the first rectangle resized by its handle, to that rounding.
 *
 * @param rect - The rectangle, as it was when the pointer took the handle
 * @param handle - The handle the pointer drags
 * @param delta - How far the pointer has gone since it took the handle, in the units of the rectangle
 * @param options - Whether the ratio is kept
 * @returns The resized rectangle
 */
export function resizeRect(rect: IRect, handle: THandle, delta: IPoint, options: IResizeOptions = {}): IRect {
  const sides = HANDLE_SIDES[handle];

  if (options.keepRatio !== true || rect.width === 0 || rect.height === 0) {
    const [x, width] = dragSpan(rect, EAxis.X, sides.x, delta.x);
    const [y, height] = dragSpan(rect, EAxis.Y, sides.y, delta.y);

    return { x, y, width, height };
  }

  const growth = { x: sides.x * delta.x, y: sides.y * delta.y };
  const lead = findLead(rect, growth);
  const follower = getCrossAxis(lead);
  const [start, size] = dragSpan(rect, lead, sides[lead], delta[lead]);
  const grown = growRect(rect, follower, sides[follower], getSize(rect, follower) * growth[lead] / getSize(rect, lead));

  return lead === EAxis.X
    ? { x: start, y: grown.y, width: size, height: grown.height }
    : { x: grown.x, y: start, width: grown.width, height: size };
}
