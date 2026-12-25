import type { TNullable } from "@eoussama/core";
import type { IVector2 } from "@satd/model";

import type { IDisplayList } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { isPointInRectangle, normalizeRectangle } from "./rectangle.helper.ts";



/**
 * @description
 * Find the TextDraw that is on top at a point of the screen: the one the game paints there last.
 * It goes by the rectangles the game paints, not by what shows in them. A glyph counts over the whole rectangle
 * it is drawn in, a rectangle that is turned around counts over the place it covers,
 * and a see-through color counts like any other.
 * The text of a TextDraw can be on top of the box or the sprite of a TextDraw with a higher id,
 * since the game paints text later than it draws it.
 * See "Three things are drawn at once, and text is not" in docs/rendering/order.md.
 *
 * @param list - The display list of the screen
 * @param point - The point, in pixels from the left and the top of the screen
 * @returns The id of the TextDraw on top at the point, or null if the game paints nothing there
 */
export function findTopTextDraw(list: IDisplayList, point: IVector2): TNullable<string> {
  const top = list.commands.findLast(command => isPointInRectangle(normalizeRectangle(command.rectangle), point));

  return top?.textdrawId ?? null;
}

/**
 * @description
 * Find the TextDraw a click at a point of the screen lands on, the way the client picks it while a player selects
 * TextDraws. It tests the click area of every selectable TextDraw it has drawn, from the lowest id to the highest,
 * and keeps the last one that holds the cursor. So the highest id under the cursor wins, and a player's own TextDraw
 * wins over a global one. What is painted over what plays no part in it: the click area is not the box and not the text,
 * and a TextDraw can be clicked where another one is painted over it.
 * The cursor of the game stands on a whole pixel. A point between two pixels counts for the pixel it lies in.
 * See "Which TextDraw is hit" in docs/rendering/selection.md.
 *
 * @param list - The display list of the screen
 * @param point - Where the cursor is, in pixels from the left and the top of the screen
 * @returns The id of the TextDraw the click lands on, or null if no click area holds the point
 */
export function findClickedTextDraw(list: IDisplayList, point: IVector2): TNullable<string> {
  const clicked = list.textdraws.findLast(textdraw => isDefined(textdraw.clickArea) && isPointInRectangle(textdraw.clickArea, point));

  return clicked?.id ?? null;
}
