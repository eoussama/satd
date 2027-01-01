import type { ICommand } from "../types/command.type.ts";

import { canRedo, redoLabel } from "@satd/history";
import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { travelInSight } from "../guide/change.helper.ts";
import { settleTyping } from "../sheet/engine.helper.ts";



/**
 * @description
 * Redo the step of the document that was undone last
 */
export const redoCommand: ICommand = {
  id: ECommand.REDO,
  title: t("commands.redo.redo"),
  words: t("commands.againForwardRepeat"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+shift+z", "mod+y"],
  whileTyping: false,
  repeats: true,
  isAvailable: () => canRedo(useDocumentStore.getState().history),
  detail: () => redoLabel(useDocumentStore.getState().history),
  run: () => {
    // What was just typed in the text of the document is the last step, though the document may not say it yet.
    settleTyping();
    travelInSight(useDocumentStore.getState().redo, true);
  },
};
