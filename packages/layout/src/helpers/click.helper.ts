import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { IRectangle, IScreen } from "../types/index.ts";

import { encodeText } from "@satd/fonts";
import { EAlignment, isTextFont, MAX_TEXT_LENGTH } from "@satd/model";

import { getPixelsPerUnit, toTextPosition, toTextWidth } from "./screen.helper.ts";
import { toSpriteRectangle } from "./sprite.helper.ts";
import { checkText } from "./text.helper.ts";



// Every step here is rounded to 32 bits with Math.fround, in the client's order, before its fraction is dropped:
// a last digit that differs from the client's can move an edge by a whole pixel.

/**
 * @description
 * Drop the fraction of a number, toward zero, the way the client does to store an edge as a whole pixel
 *
 * @param value - The number
 * @returns The whole number
 */
function truncate(value: number): number {
  return Math.trunc(value) + 0;
}

/**
 * @description
 * Find the click area the client stores for text.
 * Both values of the text size are scaled across the screen, also where one is used as a height.
 *
 * @param textdraw - The TextDraw
 * @param screen - The screen
 * @returns The click area, in whole pixels
 */
function toTextClickArea(textdraw: ITextDraw, screen: IScreen): IRectangle {
  const { x, y } = toTextPosition(textdraw.position, screen);
  const wrap = toTextWidth(textdraw.textSize.x, screen);
  const center = toTextWidth(textdraw.textSize.y, screen);
  const top = truncate(y);

  if (textdraw.alignment === EAlignment.RIGHT) {
    return { left: truncate(Math.fround(x - Math.fround(wrap - x))), top, right: truncate(x), bottom: truncate(Math.fround(y + center)) };
  }

  if (textdraw.alignment === EAlignment.CENTER) {
    const left = truncate(Math.fround(x - Math.fround(center * 0.5)));

    return { left, top, right: truncate(center) + left, bottom: truncate(Math.fround(y + wrap)) };
  }

  return { left: truncate(x), top, right: truncate(Math.fround(Math.fround(wrap - x) + x)), bottom: truncate(Math.fround(y + center)) };
}

/**
 * @description
 * Find the click area the client stores for a sprite or a model preview.
 * Its right and bottom edges are counted from the left and top ones after their fraction was dropped,
 * so they can lie a pixel off the edges of the rectangle the picture is drawn in.
 *
 * @param textdraw - The TextDraw
 * @param screen - The screen
 * @returns The click area, in whole pixels
 */
function toSpriteClickArea(textdraw: ITextDraw, screen: IScreen): IRectangle {
  const unit = getPixelsPerUnit(screen);
  const rectangle = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);
  const left = truncate(rectangle.left);
  const top = truncate(rectangle.top);

  return {
    left,
    top,
    right: truncate(Math.fround(Math.fround(unit.x * Math.fround(textdraw.textSize.x)) + left)),
    bottom: truncate(Math.fround(Math.fround(unit.y * Math.fround(textdraw.textSize.y)) + top)),
  };
}

/**
 * @description
 * Find the rectangle the client stores for a TextDraw each time it draws it, which is where a click lands
 * once the TextDraw is selectable. It comes from the position and the text size alone: it is not the box,
 * it does not follow the text, and its edges are whole pixels.
 * The client hits it from its left and top edges up to, and not including, its right and bottom ones,
 * so a rectangle that is turned around or has no size is never hit.
 * The client stores none for text that is empty, which it does not draw, and stores one for text that starts
 * with an asterisk, which draws nothing. It creates nothing at all for a text of 800 bytes or more.
 * A sprite or a model preview that holds no texture slot is drawn as text, and the client stores the rectangle of text
 * for it: by its alignment, and none when its text is empty.
 * See "The rectangle" in docs/rendering/selection.md and "Which kind it is" in docs/rendering/properties.md.
 *
 * @param textdraw - The TextDraw
 * @param screen - The screen
 * @param hasSlot - Whether the client holds a texture slot for it, which only a sprite or a model preview can lack
 * @returns The click area in whole pixels, or null if the client stores none
 */
export function getClickArea(textdraw: ITextDraw, screen: IScreen, hasSlot: boolean = true): TNullable<IRectangle> {
  const { bytes } = encodeText(textdraw.text);

  if (bytes.length > MAX_TEXT_LENGTH) {
    return null;
  }

  if (!isTextFont(textdraw.font) && hasSlot) {
    return toSpriteClickArea(textdraw, screen);
  }

  return checkText(bytes).bytes.length === 0 ? null : toTextClickArea(textdraw, screen);
}
