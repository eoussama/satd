import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { IPoint, IRect } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";

import { findPaintedTextDraws, findTopTextDraw } from "@satd/layout";
import { isTextFont } from "@satd/model";
import { PIXEL_CENTER } from "@satd/raster";
import { toDrawOrder } from "../layers/order.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";



/**
 * @description
 * Check if a place is in a rectangle, or no further outside it than some slack
 *
 * @param point - The place
 * @param rect - The rectangle
 * @param slack - How far outside the rectangle the place may be
 * @returns True if the place is near enough, false otherwise
 */
function isNear(point: IPoint, rect: IRect, slack: number): boolean {
  return point.x >= rect.x - slack && point.x <= rect.x + rect.width + slack && point.y >= rect.y - slack && point.y <= rect.y + rect.height + slack;
}

/**
 * @description
 * Check if a place the game paints something of a TextDraw at is on what shows of it. A letter is cut from a cell that is as wide
 * for an i as for a W, and the game paints the empty part of the cell too: after the last letter of a large text it reaches
 * over whatever stands beside it, with nothing to see there. So a text ends where its frame does,
 * but for the pixel its edge runs through. Anything else is painted where it shows.
 *
 * @param layout - The layout of the document on the target screen
 * @param textdraws - The TextDraws of the document
 * @param id - The id of the TextDraw
 * @param point - The place, in world units
 * @param slack - How far outside a rectangle the place may be and still be over it, in world units
 * @returns True if the place is on what shows, false when it is on the empty part of a letter's cell alone
 */
function isShown(layout: IScreenLayout, textdraws: ReadonlyArray<ITextDraw>, id: string, point: IPoint, slack: number): boolean {
  const textdraw = textdraws.find(other => other.id === id);

  return textdraw === undefined || !isTextFont(textdraw.font) || isNear(point, getTextDrawBounds(textdraw, layout), Math.max(slack, 1));
}

/**
 * @description
 * Find the TextDraw a place of the target screen is over, from the layout of the document.
 *
 * It is the TextDraw the game paints last at that place, which is the one seen over the others there: the layout says
 * which, by the rectangles the game paints. That is not always the one created last, since the game paints text
 * later than it draws it (docs/rendering/order.md). What counts is the pixel of the screen the place is in,
 * which the game fills whole: far zoomed in, a place near an edge is over what shows there and not over what is beside it.
 * The empty part of the cell a letter is cut from is painted as well, and does not count.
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
  const isFound = (id: string): boolean => !isSkipped(id) && isShown(layout, textdraws, id, point, slack);
  const top = findTopTextDraw(layout.list, pixel);

  if (top !== null && isFound(top)) {
    return top;
  }

  // The one on top is passed over: what the game paints under it there is looked for, leaving out what is skipped.
  const under = top === null ? undefined : findPaintedTextDraws(layout.list, pixel).find(isFound);

  if (under !== undefined) {
    return under;
  }

  const drawn = toDrawOrder(textdraws);

  for (let index = drawn.length - 1; index >= 0; index--) {
    const textdraw = drawn[index];

    if (textdraw === undefined || isSkipped(textdraw.id)) {
      continue;
    }

    if (isNear(point, getTextDrawBounds(textdraw, layout), slack)) {
      return textdraw.id;
    }
  }

  return null;
}

/**
 * @description
 * Find every TextDraw a place of the target screen is over, from the one seen over the others down.
 * The first is the one findTextDrawAt finds. Under it come the others the game paints something of there, by what it paints last,
 * and then those whose rectangle alone holds the place, by the order the game draws them in.
 * It is how a click on a stack reaches what lies under what.
 *
 * @param layout - The layout of the document on the target screen
 * @param textdraws - The TextDraws, in the order of the document
 * @param point - The place, in world units, which are the pixels of the target screen
 * @param slack - How far outside a rectangle the place may be and still be over it, in world units
 * @param isSkipped - Tells of a TextDraw the pointer does not find, by its id, such as one that is hidden or locked
 * @returns The ids of the TextDraws, none when the place is over none
 */
export function findTextDrawsAt(layout: IScreenLayout, textdraws: ReadonlyArray<ITextDraw>, point: IPoint, slack: number, isSkipped: (id: string) => boolean): Array<string> {
  const pixel = { x: Math.floor(point.x) + PIXEL_CENTER, y: Math.floor(point.y) + PIXEL_CENTER };
  const painted = findPaintedTextDraws(layout.list, pixel).filter(id => !isSkipped(id) && isShown(layout, textdraws, id, point, slack));
  const placed = toDrawOrder(textdraws)
    .filter(textdraw => !isSkipped(textdraw.id) && isNear(point, getTextDrawBounds(textdraw, layout), slack))
    .map(textdraw => textdraw.id);

  return [...new Set([...painted, ...placed.reverse()])];
}
