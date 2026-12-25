import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { duplicateTextDraws } from "../document/document.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { createId } from "../utils/id.ts";



/**
 * @description
 * Duplicate the selected TextDraws, as one step, and select the copies in their place
 */
export const duplicateCommand: ICommand = {
  id: ECommand.DUPLICATE,
  title: "Duplicate",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+d"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { history, selection, change, select } = useDocumentStore.getState();
    const { document, copies } = duplicateTextDraws(history.present.state, selection, createId);

    change("Duplicate", () => document);
    select(copies);
  },
};
