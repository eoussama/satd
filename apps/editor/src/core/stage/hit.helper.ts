import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import { toDrawOrder } from "../layers/order.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";



/**
 * @description
 * Find the TextDraw a place of the canvas is over: of those whose rectangle holds the place, the one the game draws last,
 * which is the one seen over the others there. A rectangle is taken from the one place the editor takes it from,
 * getTextDrawBounds, and is given some slack on every side, so that one too thin to point at can still be found.
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param point - The place, in canvas units
 * @param slack - How far outside a rectangle the place may be on each axis and still be over it, in canvas units
 * @param isSkipped - Tells of a TextDraw the pointer does not find, such as one that is hidden
 * @returns The TextDraw the place is over, or null when it is over none
 */
export function findTextDrawAt(textdraws: ReadonlyArray<ITextDraw>, point: IPoint, slack: IPoint, isSkipped: (textdraw: ITextDraw) => boolean): TNullable<ITextDraw> {
  const drawn = toDrawOrder(textdraws);

  for (let index = drawn.length - 1; index >= 0; index--) {
    const textdraw = drawn[index];

    if (textdraw === undefined || isSkipped(textdraw)) {
      continue;
    }

    const bounds = getTextDrawBounds(textdraw);
    const left = Math.min(bounds.x, bounds.x + bounds.width) - slack.x;
    const right = Math.max(bounds.x, bounds.x + bounds.width) + slack.x;
    const top = Math.min(bounds.y, bounds.y + bounds.height) - slack.y;
    const bottom = Math.max(bounds.y, bounds.y + bounds.height) + slack.y;

    if (point.x >= left && point.x <= right && point.y >= top && point.y <= bottom) {
      return textdraw;
    }
  }

  return null;
}
