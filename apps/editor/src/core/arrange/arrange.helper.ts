import type { IDocument, ITextDraw, IVector2 } from "@satd/model";
import type { TAxis, TRectAlignment } from "@satd/snap";
import type { IPoint, IRect, ISize } from "@satd/viewport";

import type { TAlignTarget } from "../enums/align-target.enum.ts";
import type { IScreenLayout } from "../types/layout.type.ts";

import { isTextFont, toFloat32 } from "@satd/model";
import { alignRects, distributeRects, EAxis, EDistribution } from "@satd/snap";
import { DRAG_TOLERANCE } from "../consts/drag.const.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { shiftTextDraw } from "../move/move.helper.ts";
import { tidyRect } from "../move/snapping.helper.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { holdNeat } from "../textdraw/neat.helper.ts";
import { getScreenRect, getUnitSize } from "../view/units.helper.ts";



/**
 * @description
 * Tell what some TextDraws are aligned to and spread over: what was chosen, or the screen for one alone,
 * which has nothing else to be aligned to
 *
 * @param target - What was chosen
 * @param count - How many TextDraws there are
 * @returns What they are arranged against
 */
export function getAlignTarget(target: TAlignTarget, count: number): TAlignTarget {
  return count > 1 ? target : EAlignTarget.SCREEN;
}

/**
 * @description
 * Move TextDraws of a document each to a place of its own, told as where its rectangle goes in the world.
 * Its position is written with no more decimals than show, and one that is where it should be stays as it is.
 *
 * @param document - The document
 * @param textdraws - The TextDraws to move
 * @param rects - Where the rectangle of each is, in the same order
 * @param places - Where the rectangle of each goes, in the same order
 * @param screen - The target screen, in pixels
 * @returns The document with the TextDraws moved, or the same document when none of them moves
 */
function place(document: IDocument, textdraws: ReadonlyArray<ITextDraw>, rects: ReadonlyArray<IRect>, places: ReadonlyArray<IPoint>, screen: ISize): IDocument {
  const unit = getUnitSize(screen);
  const offsets = new Map<string, IVector2>(textdraws.map((textdraw, index) => {
    const toOffset = (axis: TAxis): number => {
      const distance = ((places[index]?.[axis] ?? 0) - (rects[index]?.[axis] ?? 0)) / unit[axis];
      const position = textdraw.position[axis];

      return holdNeat(position + distance, position, DRAG_TOLERANCE / unit[axis]) - position;
    };

    return [textdraw.id, { x: toOffset(EAxis.X), y: toOffset(EAxis.Y) }];
  }));

  return editTextDraws(document, [...offsets.keys()], textdraw => shiftTextDraw(textdraw, offsets.get(textdraw.id) ?? { x: 0, y: 0 }));
}

/**
 * @description
 * Tell where the middle of a rectangle is on an axis
 *
 * @param rect - The rectangle, or nothing, which is at the start of the axis
 * @param axis - The axis
 * @returns The place, in world units
 */
function toMiddle(rect: IRect | undefined, axis: TAxis): number {
  return rect === undefined ? 0 : axis === EAxis.X ? rect.x + rect.width / 2 : rect.y + rect.height / 2;
}

/**
 * @description
 * Align TextDraws of a document on one line, by what the game draws of each: the left, the center or the right,
 * the top, the middle or the bottom of the rectangle around them all, or of the screen
 *
 * @param document - The document
 * @param textdraws - The TextDraws to align
 * @param layout - The layout of the document on the target screen
 * @param alignment - The line to align them on
 * @param target - What they are aligned to
 * @returns The document with the TextDraws aligned, or the same document when they are already
 */
export function alignTextDraws(document: IDocument, textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout, alignment: TRectAlignment, target: TAlignTarget): IDocument {
  const rects = textdraws.map(textdraw => tidyRect(getTextDrawBounds(textdraw, layout)));
  const frame = getAlignTarget(target, textdraws.length) === EAlignTarget.SCREEN ? getScreenRect(layout.screen) : undefined;

  return place(document, textdraws, rects, alignRects(rects, alignment, frame), layout.screen);
}

/**
 * @description
 * Spread TextDraws of a document along an axis so that the gaps between them are as wide as each other.
 * Among themselves the first and the last stay where they are, and those between are spread. Over the screen the first goes
 * to one edge and the last to the other.
 *
 * @param document - The document
 * @param textdraws - The TextDraws to spread
 * @param layout - The layout of the document on the target screen
 * @param axis - The axis to spread them along
 * @param target - What they are spread over
 * @returns The document with the TextDraws spread, or the same document when they are already
 */
export function distributeTextDraws(document: IDocument, textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout, axis: TAxis, target: TAlignTarget): IDocument {
  const rects = textdraws.map(textdraw => tidyRect(getTextDrawBounds(textdraw, layout)));

  if (getAlignTarget(target, textdraws.length) !== EAlignTarget.SCREEN) {
    return place(document, textdraws, rects, distributeRects(rects, axis, EDistribution.GAPS), layout.screen);
  }

  // Over the screen they are laid one after the other from edge to edge, in the order they come in now, by their middles.
  const size = axis === EAxis.X ? "width" : "height";
  const order = [...rects.keys()].sort((one, other) => toMiddle(rects[one], axis) - toMiddle(rects[other], axis));
  const gap = (layout.screen[size] - rects.reduce((sum, rect) => sum + rect[size], 0)) / Math.max(1, rects.length - 1);
  const places: Array<IPoint> = [...rects];
  let next = 0;

  for (const index of order) {
    const rect = rects[index];

    if (rect !== undefined) {
      places[index] = { x: rect.x, y: rect.y, [axis]: next };
      next += rect[size] + gap;
    }
  }

  return place(document, textdraws, rects, places, layout.screen);
}

/**
 * @description
 * Turn the sprites and the model previews among TextDraws of a document around where they are, along an axis.
 * The game mirrors one whose text size is below zero (docs/rendering/sprites.md): its position goes to the other side
 * of its rectangle, and its size back from there. It mirrors nothing else, so text and boxes are left alone.
 *
 * @param document - The document
 * @param ids - The ids of the TextDraws
 * @param axis - The axis to turn them around on: the x axis swaps left and right
 * @returns The document with the pictures turned around, or the same document when there is none among the TextDraws
 */
export function flipTextDraws(document: IDocument, ids: ReadonlyArray<string>, axis: TAxis): IDocument {
  return editTextDraws(document, ids, (textdraw) => {
    const { position, textSize, font } = textdraw;

    if (isTextFont(font) || textSize[axis] === 0) {
      return textdraw;
    }

    return {
      ...textdraw,
      position: { ...position, [axis]: toFloat32(position[axis] + textSize[axis]) },
      textSize: { ...textSize, [axis]: -textSize[axis] },
    };
  });
}
