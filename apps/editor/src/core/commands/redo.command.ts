import type { ICommand } from "../types/command.type.ts";

import { canRedo, redoLabel } from "@satd/history";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Redo the step of the document that was undone last
 */
export const redoCommand: ICommand = {
  id: ECommand.REDO,
  title: "Redo",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+shift+z", "mod+y"],
  whileTyping: false,
  repeats: true,
  isAvailable: () => canRedo(useDocumentStore.getState().history),
  detail: () => redoLabel(useDocumentStore.getState().history),
  run: () => useDocumentStore.getState().redo(),
};
