import type { IVector2 } from "@satd/model";

import type { IFontState, IRectangle } from "../types/index.ts";

import { EAlignment } from "@satd/model";

import { BOX_LINE_COUNTS, BOX_PADDING, RIGHT_JUSTIFY_WRAP } from "../consts/index.ts";
import { getLinePitch } from "./line.helper.ts";



/**
 * @description
 * Find the rectangle of the box the game draws behind a text.
 * The box follows the limit lines wrap at, not the text: it runs from the position to the wrap edge for text aligned
 * to the left, is as wide as the center size around the position for centered text, and runs from the game's right
 * justify wrap to the position for text aligned to the right. It is as high as the lines, and reaches 4 real pixels
 * further on every side. The game does not check that its left edge lies left of its right one.
 * Every step is rounded to 32 bits with Math.fround, as the game computes it.
 * See "The rectangle" in docs/rendering/box.md.
 *
 * @param state - The state of the font code
 * @param position - Where the text is anchored, in pixels
 * @param lineCount - How many lines the text breaks into
 * @returns The rectangle of the box, in pixels
 */
export function getBoxRectangle(state: IFontState, position: IVector2, lineCount: number): IRectangle {
  const height = Math.fround(getLinePitch(state) * (lineCount % BOX_LINE_COUNTS));
  const half = Math.fround(Math.fround(state.centerSize * 0.5) + BOX_PADDING);
  const top = Math.fround(position.y - BOX_PADDING);
  const bottom = Math.fround(Math.fround(position.y + height) + BOX_PADDING);

  if (state.alignment === EAlignment.CENTER) {
    return { left: Math.fround(position.x - half), top, right: Math.fround(position.x + half), bottom };
  }

  if (state.alignment === EAlignment.RIGHT) {
    return { left: Math.fround(RIGHT_JUSTIFY_WRAP - BOX_PADDING), top, right: Math.fround(position.x + BOX_PADDING), bottom };
  }

  return { left: Math.fround(position.x - BOX_PADDING), top, right: Math.fround(state.wrapEdge + BOX_PADDING), bottom };
}
