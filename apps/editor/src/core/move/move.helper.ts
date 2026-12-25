import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw, IVector2 } from "@satd/model";
import type { ISnapOptions, ISnapTargets, TAxis } from "@satd/snap";

import type { IPoint, ISize } from "@satd/viewport";
import type { IMove, IMoveSubject, ISnapping } from "../types/move.type.ts";

import { EAxis, roundToStep, snapMove } from "@satd/snap";
import { DRAG_TOLERANCE } from "../consts/drag.const.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { toNeat } from "../textdraw/neat.helper.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";



/**
 * @description
 * How many decimals the places something is moved to are written with. What is beyond them is the noise floats leave.
 */
const DECIMALS = 4;

/**
 * @description
 * Tell which way a drag that keeps to one axis goes: the way it went the further, which is across when it went as far both ways
 *
 * @param delta - How far the pointer went
 * @returns The axis
 */
export function getMainAxis(delta: IPoint): TAxis {
  return Math.abs(delta.y) > Math.abs(delta.x) ? EAxis.Y : EAxis.X;
}

/**
 * @description
 * Leave out of what a drag can catch on whatever would pull it off the one axis it keeps to
 *
 * @param snapping - What the drag can catch on
 * @param axis - The axis it keeps to
 * @returns What it can catch on along that axis alone
 */
function keepAxis(snapping: ISnapping, axis: TAxis): ISnapping {
  const { targets, options } = snapping;
  const only = <T>(lists: Readonly<Record<TAxis, ReadonlyArray<T>>>): Record<TAxis, ReadonlyArray<T>> => ({ x: axis === EAxis.X ? lists.x : [], y: axis === EAxis.Y ? lists.y : [] });
  const kept: ISnapTargets = { candidates: only(targets.candidates), neighbors: only(targets.neighbors) };
  const { grid } = options;
  const kinds: ISnapOptions = grid === undefined
    ? options
    : { ...options, grid: { ...grid, size: { x: axis === EAxis.X ? grid.size.x : 0, y: axis === EAxis.Y ? grid.size.y : 0 } } };

  return { targets: kept, options: kinds };
}

/**
 * @description
 * Work out how far a drag takes what it moves.
 *
 * - On an axis where it comes near something to catch on, it goes right there, whatever the number that makes:
 *   two edges that are said to be on one line are on one line.
 * - On any other the TextDraw the pointer took hold of lands on a multiple of the step, while positions are rounded,
 *   and where the pointer has it otherwise. The other TextDraws keep their distance from it, whatever their own positions are.
 * - Back where the pointer took hold of it everything is where it was, on a round position or not and near something or not.
 *
 * The guides are those of the place it ends up at, so an edge that only happens to lie on a line shows one too.
 *
 * @param subject - What is moved, as it was when the drag began
 * @param delta - How far the pointer went since, in world units
 * @param isStraight - Whether the drag keeps to one axis
 * @param snapping - What it can catch on, or null while it catches on nothing
 * @param screen - The target screen, in pixels
 * @param step - The step a position is rounded to, in canvas units, or null when it is not
 * @returns How far everything goes, and the guides to draw
 */
export function findMove(subject: IMoveSubject, delta: IPoint, isStraight: boolean, snapping: TNullable<ISnapping>, screen: ISize, step: TNullable<number>): IMove {
  const { rect, lead } = subject;

  if (delta.x === 0 && delta.y === 0) {
    return { offset: { x: 0, y: 0 }, guides: null };
  }

  const unit = getUnitSize(screen);
  const main = isStraight ? getMainAxis(delta) : null;
  const moved = { ...rect, x: main === EAxis.Y ? rect.x : rect.x + delta.x, y: main === EAxis.X ? rect.y : rect.y + delta.y };
  const kept = snapping !== null && main !== null ? keepAxis(snapping, main) : snapping;
  const snapped = kept === null ? null : snapMove(moved, kept.targets, kept.options);

  /**
   * @description
   * Tell how far everything goes on one axis, and where that leaves the rectangle around it
   *
   * @param axis - The axis
   * @returns The distance, in canvas units, and the place, in world units
   */
  const settle = (axis: TAxis): readonly [offset: number, place: number] => {
    if (main !== null && main !== axis) {
      return [0, rect[axis]];
    }

    const position = lead.position[axis];
    const reached = (snapped?.rect ?? moved)[axis];
    const asked = position + (reached - rect[axis]) / unit[axis];
    const isCaught = (kept?.options.grid?.size[axis] ?? 0) > 0 || [...snapped?.lines ?? [], ...snapped?.gaps ?? []].some(guide => guide.axis === axis);

    // Where it lands is a hair away from what it caught on, for a number that reads well. The guides are drawn where it caught.
    if (isCaught || step === null) {
      return [toNeat(asked, DRAG_TOLERANCE / unit[axis]) - position, reached];
    }

    const offset = roundToStep(asked, step) - position;

    return [offset, rect[axis] + offset * unit[axis]];
  };

  const [across, x] = settle(EAxis.X);
  const [down, y] = settle(EAxis.Y);
  const { lines, gaps } = kept === null ? { lines: [], gaps: [] } : snapMove({ ...rect, x, y }, kept.targets, { threshold: 0 });

  return { offset: { x: across, y: down }, guides: lines.length + gaps.length === 0 ? null : { lines, gaps } };
}

/**
 * @description
 * Move a TextDraw, and leave no noise of floats in where it lands: 100 and 1.1 make 101.1
 *
 * @param textdraw - The TextDraw
 * @param offset - How far to move it, in canvas units
 * @returns The moved TextDraw, or the very same one when it goes nowhere
 */
export function shiftTextDraw(textdraw: ITextDraw, offset: IVector2): ITextDraw {
  if (offset.x === 0 && offset.y === 0) {
    return textdraw;
  }

  const tidied = {
    x: offset.x === 0 ? 0 : Number((textdraw.position.x + offset.x).toFixed(DECIMALS)) - textdraw.position.x,
    y: offset.y === 0 ? 0 : Number((textdraw.position.y + offset.y).toFixed(DECIMALS)) - textdraw.position.y,
  };

  return moveTextDraw(textdraw, tidied);
}

/**
 * @description
 * Move TextDraws of a document, all by as much, so that they keep their distance from one another
 *
 * @param document - The document
 * @param ids - The ids of the TextDraws to move
 * @param offset - How far to move them, in canvas units
 * @returns The document with the TextDraws moved, or the same document when nothing of it moves
 */
export function shiftTextDraws(document: IDocument, ids: ReadonlyArray<string>, offset: IVector2): IDocument {
  return editTextDraws(document, ids, textdraw => shiftTextDraw(textdraw, offset));
}

/**
 * @description
 * Tell how far one pixel of the target screen is from where something is, on one axis.
 * It goes from pixel to pixel: a place that is all but on one goes to the next one, so that steps add up to whole pixels
 * and as many back come home, however short the numbers are written.
 *
 * @param place - Where it is on the axis, in canvas units
 * @param way - Which way it goes: 1 toward the right or the bottom, -1 the other way
 * @param unit - How many pixels a canvas unit takes on the axis
 * @returns The distance to go, in canvas units
 */
export function getPixelStep(place: number, way: number, unit: number): number {
  const pixel = place * unit;
  const nearest = Math.round(pixel);
  const from = Math.abs(pixel - nearest) <= DRAG_TOLERANCE * 2 ? nearest : pixel;

  return toNeat((from + way) / unit, DRAG_TOLERANCE / unit) - place;
}
