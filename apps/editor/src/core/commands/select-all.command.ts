import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { readSelectable } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { readFoundInList } from "../layers/search.helper.ts";



/**
 * @description
 * Read what is all there is to select where the keys are
 *
 * @returns The ids of the TextDraws, in the order of the document
 */
function readAll(): ReadonlyArray<string> {
  const found = readFoundInList();
  const ids = readSelectable();

  return found === null ? ids : ids.filter(id => found.has(id));
}

/**
 * @description
 * Select every TextDraw of the document that is neither hidden nor locked, in the order the document has them.
 * From the list of layers, while something is searched for in it, it is every one that is found: the others are not there to be seen selected.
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
    const ids = readAll();

    return ids.length > 0 && (ids.length !== selected.size || ids.some(id => !selected.has(id)));
  },
  run: () => useDocumentStore.getState().select(readAll()),
};
