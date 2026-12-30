import type { IDocument, ITextDraw, IVector2, TScope } from "@satd/model";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { IScreenLayout } from "../types/layout.type.ts";

import { toDerivedId } from "@satd/dsl";
import { CANVAS_HEIGHT, CANVAS_WIDTH, createTextDraw, DEFAULT_TEXTDRAW, moveTextDraw } from "@satd/model";
import { roundPointToStep } from "@satd/snap";
import { KINDS } from "../consts/kind.const.ts";
import { listIds } from "../document/id.helper.ts";
import { worldToCanvasRect } from "../view/units.helper.ts";
import { getTextDrawBounds } from "./bounds.helper.ts";
import { findFreeName } from "./name.helper.ts";



/**
 * @description
 * Create the TextDraw a document is given when one of a kind is added: what the kind starts as,
 * under a name no TextDraw of the document has and the id that name gives, with the middle of its rectangle at a place of the canvas
 * and its position in whole units. It is centered by its bounds, which the layout gives: by what the game draws of it
 * on the target screen, with the widths in force.
 *
 * @param document - The document the TextDraw is for
 * @param layout - The layout of the document on the target screen, which says how a TextDraw is laid out there
 * @param kind - The kind of TextDraw to create
 * @param center - Where its middle goes, in canvas units
 * @param scope - Who the TextDraw is made for, which is the server unless given
 * @returns The TextDraw, which the document does not hold yet
 */
export function createNewTextDraw(document: IDocument, layout: IScreenLayout, kind: TTextDrawKind, center: IVector2, scope: TScope = DEFAULT_TEXTDRAW.scope): ITextDraw {
  const name = findFreeName(new Set(document.textdraws.map(textdraw => textdraw.name)));
  const created = createTextDraw({ id: toDerivedId(name, listIds(document)), name, scope, ...KINDS[kind].init });

  // It is measured in the middle of the canvas, where all of it shows. The game draws no glyph that starts off the screen,
  // and at the corner a TextDraw starts at, one can by a hair's breadth on a screen that is no whole number of canvases.
  const textdraw = moveTextDraw(created, { x: CANVAS_WIDTH / 2 - created.position.x, y: CANVAS_HEIGHT / 2 - created.position.y });
  const bounds = worldToCanvasRect(getTextDrawBounds(textdraw, layout), layout.screen);
  const moved = { x: center.x - bounds.width / 2 - bounds.x, y: center.y - bounds.height / 2 - bounds.y };
  const position = roundPointToStep({ x: textdraw.position.x + moved.x, y: textdraw.position.y + moved.y }, 1);

  return moveTextDraw(textdraw, { x: position.x - textdraw.position.x, y: position.y - textdraw.position.y });
}
