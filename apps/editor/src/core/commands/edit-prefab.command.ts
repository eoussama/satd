import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { editOriginal, readOriginal } from "../prefab/copies.helper.ts";



/**
 * @description
 * Open the prefab the selected copy is of, alone on a tab of its own
 */
export const editPrefabCommand: ICommand = {
  id: ECommand.EDIT_PREFAB,
  title: "Edit the original",
  words: "prefab, component, main, open, go to, master",
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readOriginal() !== null,
  run: () => void editOriginal(),
};
