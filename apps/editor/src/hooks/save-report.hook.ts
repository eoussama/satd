import type { ISaveReport } from "../core/types/save.type.ts";

import { isSameContent } from "../core/project/mark.helper.ts";
import { describeSaving } from "../core/project/status.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useExportStore } from "../state/export.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useViewStore } from "../state/view.state.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read what the status bar says of the saving of the project, and keep it up to date: whether the browser keeps the project
 * as it is now, and whether the file it is tied to has it. What uses it renders again when the document, what is hidden
 * or locked, the target screen, what is behind the TextDraws, the hover color, how the project is exported or the saving changes,
 * and not when the camera moves, which no file is behind by, nor in the middle of a drag on the canvas.
 *
 * @returns What to say of the saving now
 */
export function useSaveReport(): ISaveReport {
  const status = useProjectStore(state => state.status);
  const failure = useProjectStore(state => state.failure);
  const file = useProjectStore(state => state.file);
  const document = useSettledDocument(state => state.history.present.state);
  const hidden = useDocumentStore(state => state.hidden);
  const locked = useDocumentStore(state => state.locked);
  const screen = useViewStore(state => state.screen);
  const background = useViewStore(state => state.background);
  const hoverColor = useViewStore(state => state.hoverColor);
  const hoverNamed = useViewStore(state => state.hoverNamed);
  const exported = useExportStore(state => state.settings);
  const behind = file !== null && !isSameContent({ ...file.mark, document, hidden, locked, screen, background, hoverColor, hoverNamed, export: exported }, file.mark);

  return describeSaving(status, failure, file?.name ?? null, behind);
}
