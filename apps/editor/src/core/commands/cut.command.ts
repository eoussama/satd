import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { cutSelection } from "../clipboard/clipboard.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Copy the selected TextDraws to the clipboard and take them out of the document, as one step
 */
export const cutCommand: ICommand = {
  id: ECommand.CUT,
  title: "Cut",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+x"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => void cutSelection(),
};
