import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { removeTextDraws } from "../document/document.helper.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { deleteGuide, readSelectedGuide } from "../guide/change.helper.ts";



/**
 * @description
 * Delete the selected TextDraws that are not locked from the document, or the selected guide, as one step
 */
export const deleteCommand: ICommand = {
  id: ECommand.DELETE,
  title: "Delete",
  words: "remove, erase, trash",
  group: ECommandGroup.EDIT,
  shortcuts: ["delete", "backspace"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readUnlocked().length > 0 || readSelectedGuide() !== null,
  run: () => {
    const guide = readSelectedGuide();
    const ids = readUnlocked();

    if (guide !== null) {
      deleteGuide(guide.id);

      return;
    }

    useDocumentStore.getState().change("Delete", document => removeTextDraws(document, ids));
  },
};
