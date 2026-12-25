import type { TNullable } from "@eoussama/core";
import type { IVector2 } from "@satd/model";

import type { IDisplayList, TRun } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { GLYPH_RUN } from "../consts/index.ts";
import { readPlace } from "./place.helper.ts";
import { isPointInRectangle, normalizeRectangle } from "./rectangle.helper.ts";
import { getRuns } from "./run.helper.ts";



/**
 * @description
 * Check if the game paints something of a run at a point of the screen
 *
 * @param run - The run, or a command
 * @param point - The point
 * @returns True if a rectangle of the run holds the point, whichever way it is turned, false otherwise
 */
function isRunAt(run: TRun, point: IVector2): boolean {
  if (run.kind !== GLYPH_RUN) {
    return isPointInRectangle(normalizeRectangle(run.rectangle), point);
  }

  for (let glyph = run.first; glyph < run.first + run.count; glyph++) {
    if (isPointInRectangle(normalizeRectangle(readPlace(run.places, glyph)), point)) {
      return true;
    }
  }

  return false;
}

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
  return getRuns(list).findLast(run => isRunAt(run, point))?.textdrawId ?? null;
}

/**
 * @description
 * Find every TextDraw the game paints something of at a point of the screen, from the one seen over the others down:
 * by what it paints last of each. The first is the one findTopTextDraw finds, and it goes by the same rectangles.
 *
 * @param list - The display list of the screen
 * @param point - The point, in pixels from the left and the top of the screen
 * @returns The ids of the TextDraws, each once, or none if the game paints nothing there
 */
export function findPaintedTextDraws(list: IDisplayList, point: IVector2): Array<string> {
  const painted = getRuns(list).filter(run => isRunAt(run, point)).map(run => run.textdrawId);

  return [...new Set(painted.reverse())];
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
