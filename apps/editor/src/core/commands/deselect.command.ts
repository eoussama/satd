import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Select nothing
 */
export const deselectCommand: ICommand = {
  id: ECommand.DESELECT,
  title: "Deselect all",
  group: ECommandGroup.EDIT,
  shortcuts: ["escape"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => useDocumentStore.getState().select([]),
};
