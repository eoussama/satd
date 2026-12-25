import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { removeTextDraws } from "../document/document.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Delete the selected TextDraws from the document, as one step
 */
export const deleteCommand: ICommand = {
  id: ECommand.DELETE,
  title: "Delete",
  group: ECommandGroup.EDIT,
  shortcuts: ["delete", "backspace"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { selection, change } = useDocumentStore.getState();

    change("Delete", document => removeTextDraws(document, selection));
  },
};
