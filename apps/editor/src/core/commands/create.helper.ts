import type { ITextDraw, IVector2 } from "@satd/model";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { TTextDrawEdit } from "../properties/edit.helper.ts";
import type { IScreenLayout } from "../types/layout.type.ts";

import { screenToWorld } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { KINDS } from "../consts/kind.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { createNewTextDraw, moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { getCanvasCenter } from "../view/camera.helper.ts";
import { worldToCanvas, worldToCanvasRect } from "../view/units.helper.ts";



/**
 * @description
 * Tell where the middle of a TextDraw is on the canvas, by what the game draws of it
 *
 * @param textdraw - The TextDraw
 * @param layout - The layout of the document on the target screen
 * @returns The place, in canvas units
 */
function getMiddle(textdraw: ITextDraw, layout: IScreenLayout): IVector2 {
  const { x, y, width, height } = worldToCanvasRect(getTextDrawBounds(textdraw, layout), layout.screen);

  return { x: x + width / 2, y: y + height / 2 };
}

/**
 * @description
 * Add a TextDraw of a kind to the document, in the middle of what the camera shows, as one step, and select it.
 * One that is added from the menu of the canvas goes where the menu was opened.
 * It never lies right on one that is there: each that is added without looking elsewhere is a little down and to the right.
 * It is made for whom the settings have new TextDraws made for: the server, or each player.
 * This is what each command that creates a TextDraw does, with its own kind.
 *
 * @param kind - The kind of TextDraw to add
 * @param dress - Gives it what it shows, such as a texture. It shows what one of its kind starts with unless given.
 */
export function addNewTextDraw(kind: TTextDrawKind, dress: TTextDrawEdit = textdraw => textdraw): void {
  const { history, change } = useDocumentStore.getState();
  const { camera, stage, screen, options } = useViewStore.getState();
  const { menu } = useToolStore.getState();
  const center = menu === null ? getCanvasCenter(camera, stage, screen, options) : worldToCanvas(screenToWorld(camera, menu), screen);
  const { scope } = useSettingsStore.getState().settings.editor;
  const layout = readScreenLayout();
  const { textdraws } = history.present.state;
  const textdraw = dress(createNewTextDraw(history.present.state, layout, kind, center, scope));
  const offset = findFreeOffset(textdraws.map(other => getMiddle(other, layout)), [getMiddle(textdraw, layout)], 0);

  forgetTraces([textdraw.id]);
  change(`Add ${KINDS[kind].title.toLowerCase()}`, document => addTextDraw(document, moveTextDraw(textdraw, offset)), null, [textdraw.id]);
}
