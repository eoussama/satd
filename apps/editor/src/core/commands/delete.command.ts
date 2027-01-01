import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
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
  title: t("common.delete"),
  words: t("commands.removeEraseTrash"),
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

    useDocumentStore.getState().change(t("common.delete"), document => removeTextDraws(document, ids));
  },
};
