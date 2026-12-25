import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { KINDS } from "../consts/kind.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { createNewTextDraw } from "../textdraw/textdraw.helper.ts";
import { createId } from "../utils/id.ts";
import { getCanvasCenter } from "../view/camera.helper.ts";



/**
 * @description
 * Add a TextDraw of a kind to the document, in the middle of what the camera shows, as one step, and select it.
 * It is made for whom the settings have new TextDraws made for: the server, or each player.
 * This is what each command that creates a TextDraw does, with its own kind.
 *
 * @param kind - The kind of TextDraw to add
 */
export function addNewTextDraw(kind: TTextDrawKind): void {
  const { change, select } = useDocumentStore.getState();
  const { camera, stage, screen, options } = useViewStore.getState();
  const center = getCanvasCenter(camera, stage, screen, options);
  const { scope } = useSettingsStore.getState().settings.editor;
  const id = createId();

  const layout = readScreenLayout();

  change(`Add ${KINDS[kind].title.toLowerCase()}`, document => addTextDraw(document, createNewTextDraw(document, layout, id, kind, center, scope)));
  select([id]);
}
