import type { TNullable } from "@eoussama/core";
import type { IRectangle, TLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { IRect, ISize } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";

import { ELayoutKind, layoutTextDraw, normalizeRectangle, toSpriteRectangle, toTextPosition } from "@satd/layout";
import { isSpriteFont, isTextFont } from "@satd/model";
import { PIXEL_CENTER } from "@satd/raster";
import { SPRITE_RIMS } from "../consts/sprite.const.ts";
import { getTextExtent } from "./extent.helper.ts";
import { toSentTextDraw } from "./sent.helper.ts";



/**
 * @description
 * Tell a rectangle of the layout as a corner and a size, the right way around: its left edge left of its right one
 * and its top above its bottom, whichever way the game was handed it
 *
 * @param rectangle - The rectangle, by its four edges, in pixels of the screen
 * @returns The same place, from its top left corner, in world units
 */
export function toRect(rectangle: IRectangle): IRect {
  const { left, top, right, bottom } = normalizeRectangle(rectangle);

  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * @description
 * Tell the pixels of the screen the game fills for a rectangle, as the smallest rectangle around them.
 * A rectangle is not snapped to pixels, and the game fills a pixel or leaves it: the ones whose center the rectangle holds.
 * It counts that center from the corner of the pixel, as Direct3D 9 does, so each edge ends up at the next whole pixel.
 * The pixels are up to one off the rectangle then, which shows once a pixel of the game is many of the display:
 * what is drawn around something the game view painted goes by them.
 * One so thin that it holds no center fills nothing, and is a line where it is.
 * See "Rectangles are not snapped" and "Half a pixel" in docs/rendering/sampling.md.
 *
 * @param rect - The rectangle, in world units, which are the pixels of the screen
 * @returns The rectangle its pixels take, in world units, with whole edges
 */
export function toPaintedRect(rect: IRect): IRect {
  const x = Math.ceil(rect.x - PIXEL_CENTER);
  const y = Math.ceil(rect.y - PIXEL_CENTER);

  return { x, y, width: Math.ceil(rect.x + rect.width - PIXEL_CENTER) - x, height: Math.ceil(rect.y + rect.height - PIXEL_CENTER) - y };
}

/**
 * @description
 * Leave the empty rim of the picture of a sprite out of the rectangle it is stretched over, where it is known to have one
 *
 * @param textdraw - The sprite
 * @param rect - The rectangle its picture is stretched over
 * @returns The rectangle that shows, or the very one that was given for any other TextDraw
 */
function withoutRim(textdraw: ITextDraw, rect: IRect): IRect {
  const rim = isSpriteFont(textdraw.font) ? SPRITE_RIMS.get(textdraw.text.toLowerCase()) : undefined;

  return rim === undefined ? rect : { x: rect.x + rect.width * rim, y: rect.y + rect.height * rim, width: rect.width * (1 - 2 * rim), height: rect.height * (1 - 2 * rim) };
}

/**
 * @description
 * Tell the rectangle a TextDraw takes on a screen from where the game puts it there: the smallest rectangle that holds
 * everything that shows of it, its letters with their shadow or outline, its buttons and its box,
 * or the rectangle its sprite or its model preview is stretched over.
 * It ends where the last letter does, a little before the layout says the text does: the layout counts the whole cell
 * the letter is cut from, the empty part of it too. A disc ends where its edge does, for the same reason.
 *
 * A TextDraw the game draws nothing of still has a place, so that it can be pointed at and framed:
 *
 * - A text with nothing to draw, one that is empty or whose every glyph starts off the screen, is a point where the game
 *   would put the pen of its first line.
 * - A sprite or a model preview keeps the rectangle its position and its text size give it, also when the client
 *   creates nothing for it, or draws it as text for want of a texture slot and that text shows nothing.
 *
 * @param textdraw - The TextDraw
 * @param layout - Where the game puts it on the screen, or null if the client creates nothing for it
 * @param screen - The screen it is laid out on, in pixels
 * @returns Its rectangle, in world units, which are the pixels of the screen
 */
export function getLayoutBounds(textdraw: ITextDraw, layout: TNullable<TLayout>, screen: ISize): IRect {
  const bounds = layout?.kind === ELayoutKind.TEXT ? getTextExtent(layout).bounds : layout === null ? null : withoutRim(textdraw, toRect(layout.bounds));

  if (bounds !== null) {
    return bounds;
  }

  if (!isTextFont(textdraw.font)) {
    return withoutRim(textdraw, toRect(toSpriteRectangle(textdraw.position, textdraw.textSize, screen)));
  }

  const pen = toTextPosition(textdraw.position, screen);

  return { x: pen.x, y: pen.y, width: 0, height: 0 };
}

/**
 * @description
 * Tell the rectangle a TextDraw takes on the target screen, in world units.
 *
 * This is the one place the editor takes that rectangle from, and it answers from the layout: where the game puts
 * the TextDraw on that screen with the widths in force, its lines broken where the game breaks them, its box as the game sizes it.
 * It is exact when the widths are the user's own, and as close as the widths that stand in for them otherwise.
 * A TextDraw the layout does not know, one that is not in the document yet, is laid out by itself.
 *
 * @param textdraw - The TextDraw to measure
 * @param layout - The layout of the document on the target screen
 * @returns Its rectangle, with its left and its top where the game puts them
 */
export function getTextDrawBounds(textdraw: ITextDraw, layout: IScreenLayout): IRect {
  const known = layout.layouts.get(textdraw.id);

  return getLayoutBounds(textdraw, known === undefined ? layoutTextDraw(toSentTextDraw(textdraw), layout.data, layout.screen) : known, layout.screen);
}
