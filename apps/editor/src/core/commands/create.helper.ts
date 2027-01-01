import type { ITextDraw, IVector2 } from "@satd/model";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { TTextDrawEdit } from "../properties/edit.helper.ts";
import type { IScreenLayout } from "../types/layout.type.ts";

import { t } from "@satd/language";
import { moveTextDraw } from "@satd/model";
import { screenToWorld } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { KINDS } from "../consts/kind.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { readEntered } from "../group/entered.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { addPiece } from "../piece/place.helper.ts";
import { readPut } from "../prefab/pick.helper.ts";
import { addPrefab } from "../prefab/place.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { createNewTextDraw } from "../textdraw/textdraw.helper.ts";
import { dressPicked, hasPicker } from "../tool/picked.helper.ts";
import { findCanvas } from "../utils/focus.ts";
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
 * It is made for whom the settings have new TextDraws made for: the server, or each player. It goes into the group that was gone into, over what is in there.
 * A tool that is taken up to draw is put down with that.
 *
 * @param kind - The kind of TextDraw to add
 * @param dress - Gives it what it shows, such as a texture. It shows what was picked last for one of its kind unless given.
 */
export function addNewTextDraw(kind: TTextDrawKind, dress: TTextDrawEdit = dressPicked(kind)): void {
  const { history, change } = useDocumentStore.getState();
  const { camera, stage, screen, options } = useViewStore.getState();
  const { menu, take } = useToolStore.getState();
  const center = menu === null ? getCanvasCenter(camera, stage, screen, options) : worldToCanvas(screenToWorld(camera, menu), screen);
  const { scope } = useSettingsStore.getState().settings.editor;
  const layout = readScreenLayout();
  const { textdraws } = history.present.state;
  const textdraw = dress(createNewTextDraw(history.present.state, layout, kind, center, scope));
  const offset = findFreeOffset(textdraws.map(other => getMiddle(other, layout)), [getMiddle(textdraw, layout)], 0);
  const group = readEntered();

  take(null);
  forgetTraces([textdraw.id]);
  change(t("common.addKind", { kind: KINDS[kind].title }), document => addTextDraw(document, moveTextDraw(textdraw, offset), group), null, [textdraw.id]);
}

/**
 * @description
 * Put what a tool draws in the middle of what the camera shows, or where the menu of the canvas was opened: a TextDraw of its kind,
 * or what was picked last: something ready-made, or a prefab. Where nothing was picked and there is no prefab nothing is put there.
 *
 * @param kind - What the tool draws or puts on the canvas
 */
export function addDrawn(kind: TToolKind): void {
  if (kind !== EToolKind.PREFAB) {
    addNewTextDraw(kind);

    return;
  }

  const put = readPut();

  if (typeof put === "string") {
    addPiece(put);
  }
  else if (put !== null) {
    addPrefab(put);
  }
}

/**
 * @description
 * Take up a tool that draws or puts something on the canvas, in place of the hand: a drag that pans draws nothing.
 * The one for prefabs has its picker opened in place of that while nothing was picked and there is no prefab: it has nothing to put there yet.
 *
 * @param kind - What the tool draws or puts there
 */
export function takeTool(kind: TToolKind): void {
  if (kind === EToolKind.PREFAB && readPut() === null) {
    useToolStore.getState().take(null);
    useToolStore.getState().openPicker(kind);

    return;
  }

  const { hand, toggleHand } = useViewStore.getState();

  if (hand) {
    toggleHand();
  }

  useToolStore.getState().take(kind);
}

/**
 * @description
 * Begin a TextDraw of a kind, which is what each command does that creates one, with its own kind.
 *
 * - The tool that draws one is taken up: the next drag on the canvas draws it there and as large, and a click puts one of the usual size there.
 *   The keys go to the canvas, where Enter puts one in the middle of what is looked at and goes on to what it shows, as it does for one that is there:
 *   the key of the kind and Enter do what they did while there was no drawing.
 * - Asked for again while that tool is taken up, it opens what picks what a sprite or a model preview shows, or a prefab, beside the toolbox.
 * - From the menu of the canvas, which was opened at a place, one is put there at once.
 *
 * @param kind - The kind of TextDraw, or a prefab
 */
export function beginTextDraw(kind: TToolKind): void {
  const { menu, openPicker, tool } = useToolStore.getState();

  if (menu !== null) {
    addDrawn(kind);

    return;
  }

  if (tool === kind && hasPicker(kind)) {
    openPicker(kind);

    return;
  }

  takeTool(kind);

  if (useToolStore.getState().picker === null) {
    findCanvas()?.focus({ preventScroll: true });
  }
}
