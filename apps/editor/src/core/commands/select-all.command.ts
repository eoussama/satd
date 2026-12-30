import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { readSelectable } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Select every TextDraw of the document that is neither hidden nor locked, in the order the document has them
 */
export const selectAllCommand: ICommand = {
  id: ECommand.SELECT_ALL,
  title: "Select all",
  words: "everything, pick",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+a"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const selected = new Set(useDocumentStore.getState().selection);
    const ids = readSelectable();

    return ids.length > 0 && (ids.length !== selected.size || ids.some(id => !selected.has(id)));
  },
  run: () => useDocumentStore.getState().select(readSelectable()),
};
