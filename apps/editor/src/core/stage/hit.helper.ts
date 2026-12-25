import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";

import { findTopTextDraw, isPointInRectangle, normalizeRectangle } from "@satd/layout";
import { PIXEL_CENTER } from "@satd/raster";
import { toDrawOrder } from "../layers/order.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";



/**
 * @description
 * Find the TextDraw a place of the target screen is over, from the layout of the document.
 *
 * It is the TextDraw the game paints last at that place, which is the one seen over the others there: the layout says
 * which, by the rectangles the game paints. That is not always the one created last, since the game paints text
 * later than it draws it (docs/rendering/order.md). What counts is the pixel of the screen the place is in,
 * which the game fills whole: far zoomed in, a place near an edge is over what shows there and not over what is beside it.
 * Where the game paints nothing, a TextDraw is still found by its rectangle, which comes from the one place the editor
 * takes it from, getTextDrawBounds, with some slack on every side: a sprite with no texture paints nothing,
 * a text has gaps between its lines, and one too thin to point at can still be found. Of those, it is the one
 * the game draws last.
 *
 * @param layout - The layout of the document on the target screen
 * @param textdraws - The TextDraws, in the order of the document
 * @param point - The place, in world units, which are the pixels of the target screen
 * @param slack - How far outside a rectangle the place may be and still be over it, in world units
 * @param isSkipped - Tells of a TextDraw the pointer does not find, by its id, such as one that is hidden or locked
 * @returns The id of the TextDraw the place is over, or null when it is over none
 */
export function findTextDrawAt(layout: IScreenLayout, textdraws: ReadonlyArray<ITextDraw>, point: IPoint, slack: number, isSkipped: (id: string) => boolean): TNullable<string> {
  const pixel = { x: Math.floor(point.x) + PIXEL_CENTER, y: Math.floor(point.y) + PIXEL_CENTER };
  const top = findTopTextDraw(layout.list, pixel);

  if (top !== null && !isSkipped(top)) {
    return top;
  }

  // The one on top is passed over: what the game paints under it there is looked for, leaving out what is skipped.
  const under = top === null
    ? undefined
    : layout.list.commands.findLast(command => !isSkipped(command.textdrawId) && isPointInRectangle(normalizeRectangle(command.rectangle), pixel));

  if (under !== undefined) {
    return under.textdrawId;
  }

  const drawn = toDrawOrder(textdraws);

  for (let index = drawn.length - 1; index >= 0; index--) {
    const textdraw = drawn[index];

    if (textdraw === undefined || isSkipped(textdraw.id)) {
      continue;
    }

    const bounds = getTextDrawBounds(textdraw, layout);

    if (point.x >= bounds.x - slack && point.x <= bounds.x + bounds.width + slack && point.y >= bounds.y - slack && point.y <= bounds.y + bounds.height + slack) {
      return textdraw.id;
    }
  }

  return null;
}
