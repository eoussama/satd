import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { listNewer, updateHere } from "../prefab/follow.helper.ts";



/**
 * @description
 * Bring every copy of the document up to date with its prefab, as one step
 */
export const updateCopiesCommand: ICommand = {
  id: ECommand.UPDATE_COPIES,
  title: "Bring every copy up to date",
  words: "prefabs, update all, newer, sync, refresh, follow, components",
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => listNewer(useDocumentStore.getState().history.present.state).length > 0,
  run: () => updateHere(listNewer(useDocumentStore.getState().history.present.state)),
};
