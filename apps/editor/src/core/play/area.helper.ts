import type { IDisplayList } from "@satd/layout";
import type { IPoint } from "@satd/viewport";

import type { IClickArea } from "../types/play.type.ts";

import { isPointInRectangle } from "@satd/layout";



/**
 * @description
 * List where the cursor is tested while a player selects TextDraws, as the layout has it: a rectangle for each TextDraw
 * that is selectable and that the client draws. They are in the order the client tests them, by id: the global ones as a script creates them,
 * and a player's own after all of them.
 *
 * @param list - What the game paints for the screen
 * @returns The rectangles
 */
export function listAreas(list: IDisplayList): Array<IClickArea> {
  return list.textdraws.flatMap(({ id, clickArea }) => clickArea === null ? [] : [{ id, rectangle: clickArea }]);
}

/**
 * @description
 * Find what the cursor points at. Every TextDraw whose rectangle holds it is drawn with the hover color, and the last one,
 * which has the highest id, is the one a click names.
 * See "Hover and click" in docs/rendering/selection.md.
 *
 * @param areas - Where the cursor is tested, in the order of the ids
 * @param cursor - Where the cursor is, in pixels from the corner of the game's screen. Between two pixels it counts for the one it lies in.
 * @returns The ids of the TextDraws, from the lowest up, none when it points at nothing
 */
export function findPointed(areas: ReadonlyArray<IClickArea>, cursor: IPoint): Array<string> {
  return areas.filter(({ rectangle }) => isPointInRectangle(rectangle, cursor)).map(({ id }) => id);
}
