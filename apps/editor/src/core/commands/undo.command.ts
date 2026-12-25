import type { ICommand } from "../types/command.type.ts";

import { canUndo, undoLabel } from "@satd/history";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Undo the last step of the document
 */
export const undoCommand: ICommand = {
  id: ECommand.UNDO,
  title: "Undo",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+z"],
  whileTyping: false,
  repeats: true,
  isAvailable: () => canUndo(useDocumentStore.getState().history),
  detail: () => undoLabel(useDocumentStore.getState().history),
  run: () => useDocumentStore.getState().undo(),
};
