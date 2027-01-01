import type { ICommand } from "../types/command.type.ts";

import { canUndo, undoLabel } from "@satd/history";
import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { SHEET_STEP } from "../consts/sheet.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { travelInSight } from "../guide/change.helper.ts";
import { hasTyping, settleTyping } from "../sheet/engine.helper.ts";



/**
 * @description
 * Undo the last step of the document
 */
export const undoCommand: ICommand = {
  id: ECommand.UNDO,
  title: t("commands.undo.undo"),
  words: t("commands.backRevertTakeBack"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+z"],
  whileTyping: false,
  repeats: true,
  isAvailable: () => hasTyping() || canUndo(useDocumentStore.getState().history),
  detail: () => hasTyping() ? SHEET_STEP : undoLabel(useDocumentStore.getState().history),
  run: () => {
    // What was just typed in the text of the document is the last step, though the document may not say it yet.
    settleTyping();
    travelInSight(useDocumentStore.getState().undo, false);
  },
};
