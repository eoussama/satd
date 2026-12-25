import type { IDocument, ITextDraw, IVector2 } from "@satd/model";

import { createTextDraw } from "@satd/model";
import { alignRects, ERectAlignment, roundPointToStep } from "@satd/snap";
import { CANVAS_FRAME } from "../consts/canvas.const.ts";
import { NEW_TEXTDRAW_TEXT } from "../consts/document.const.ts";
import { getTextDrawBounds } from "./bounds.helper.ts";
import { findFreeName } from "./name.helper.ts";



/**
 * @description
 * Move a TextDraw across the canvas, keeping everything else of it
 *
 * @param textdraw - The TextDraw to move
 * @param offset - How far to move it on each axis, in canvas units
 * @returns The TextDraw at its new position
 */
export function moveTextDraw(textdraw: ITextDraw, offset: IVector2): ITextDraw {
  return { ...textdraw, position: { x: textdraw.position.x + offset.x, y: textdraw.position.y + offset.y } };
}

/**
 * @description
 * Create the TextDraw a document is given when one is added: text with the values the game starts a TextDraw with,
 * under a name no TextDraw of the document has, in the middle of the screen at a position in whole units.
 * It is centered by its bounds, so it is as well centered as they are exact.
 *
 * @param document - The document the TextDraw is for
 * @param id - The id of the TextDraw
 * @returns The TextDraw, which the document does not hold yet
 */
export function createNewTextDraw(document: IDocument, id: string): ITextDraw {
  const names = new Set(document.textdraws.map(textdraw => textdraw.name));
  const textdraw = createTextDraw({ id, name: findFreeName(names), text: NEW_TEXTDRAW_TEXT });
  const bounds = getTextDrawBounds(textdraw);
  const [centered = bounds] = alignRects([bounds], ERectAlignment.CENTER, CANVAS_FRAME);
  const [middled = bounds] = alignRects([bounds], ERectAlignment.MIDDLE, CANVAS_FRAME);
  const moved = moveTextDraw(textdraw, { x: centered.x - bounds.x, y: middled.y - bounds.y });

  return { ...moved, position: roundPointToStep(moved.position, 1) };
}
