import type { ITextDraw } from "@satd/model";
import type { THandle } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { IAxisFlags, IResizeContext } from "../types/resize.type.ts";

import { isTextFont, toFloat32 } from "@satd/model";
import { EHandle, roundToStep } from "@satd/snap";
import { DRAG_TOLERANCE, RESIZE_MIN } from "../consts/drag.const.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { toNeat } from "../textdraw/neat.helper.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { getFrameRect, getResizeFrame } from "./frame.helper.ts";
import { resizeTextDraw } from "./resize.helper.ts";



/*
 * From a rectangle that is drawn on the canvas to the numbers of a new TextDraw that have the game draw it there.
 * It is put at a corner of the rectangle first, and is then resized to the corner across from it as a handle would,
 * so that what is drawn is the same as what is dragged to that size later.
 */

/**
 * @description
 * Check if a TextDraw is a text to read, which a rectangle gives a room for its lines and no height: its letters have that
 *
 * @param textdraw - The TextDraw
 * @returns True for a text without a box, false for a box, a sprite and a model preview
 */
function isLetters(textdraw: ITextDraw): boolean {
  return isTextFont(textdraw.font) && !textdraw.useBox;
}

/**
 * @description
 * Put a TextDraw where the top left corner of what is seen of it lies at a place of the screen, and keep its size.
 * Its position is brought to the step of the settings, unless the corner caught on something: it then lies right on that.
 *
 * @param textdraw - The TextDraw
 * @param corner - The place, in world units
 * @param caught - On which axes the corner caught on something
 * @param layout - The layout of the document on the target screen
 * @param step - The step a position is rounded to, in canvas units, or null when it is not
 * @returns The TextDraw, there
 */
export function putTextDraw(textdraw: ITextDraw, corner: IPoint, caught: IAxisFlags, layout: IScreenLayout, step: IResizeContext["step"]): ITextDraw {
  const frame = getResizeFrame(textdraw, layout);
  const { x, y } = frame === null ? getTextDrawBounds(textdraw, layout) : getFrameRect(frame);
  const unit = getUnitSize(layout.screen);
  const settle = (axis: keyof IPoint, start: number): number => {
    const place = textdraw.position[axis] + (corner[axis] - start) / unit[axis];

    return step === null || caught[axis] ? toNeat(place, DRAG_TOLERANCE / unit[axis]) : roundToStep(place, step);
  };

  return moveTextDraw(textdraw, { x: settle("x", x) - textdraw.position.x, y: settle("y", y) - textdraw.position.y });
}

/**
 * @description
 * Give a new TextDraw the size that has the bottom right corner of what is seen of it lie at a place of the screen. Its other corner stays.
 *
 * - A sprite and a model preview get that width and that height.
 * - A box gets the right edge and the letter size that have the game draw it so, with the pixels the game adds around it counted in.
 *   The y of its text size, which is the height a click would have, grows as its letters do.
 * - A text gets the width as the room its lines wrap in. Its letters keep their size, and it is as high as its lines are.
 *
 * @param textdraw - The TextDraw, where it goes
 * @param corner - The place, in world units
 * @param caught - On which axes the corner caught on something, so that no number is rounded for the sake of reading well
 * @param layout - The layout of the document on the target screen
 * @param step - The step a place and a size are rounded to, in canvas units, or null when they are not
 * @returns The TextDraw, as large as that
 */
export function stretchTextDraw(textdraw: ITextDraw, corner: IPoint, caught: IAxisFlags, layout: IScreenLayout, step: IResizeContext["step"]): ITextDraw {
  const frame = getResizeFrame(textdraw, layout);

  if (frame === null) {
    return textdraw;
  }

  const { rect: { x, y }, margin } = frame;
  const handle: THandle = isLetters(textdraw) ? EHandle.RIGHT : EHandle.BOTTOM_RIGHT;
  const rect = { x, y, width: Math.max(RESIZE_MIN, corner.x - margin.right - x), height: Math.max(RESIZE_MIN, corner.y - margin.bottom - y) };
  const sized = resizeTextDraw(textdraw, frame, { handle, rect, keepRatio: false, fromCenter: false, caught }, { data: layout.data, screen: layout.screen, step });

  return !sized.useBox || textdraw.letterSize.y === 0
    ? sized
    : { ...sized, textSize: { x: sized.textSize.x, y: toFloat32(Math.max(0, Math.round(textdraw.textSize.y * sized.letterSize.y / textdraw.letterSize.y))) } };
}
