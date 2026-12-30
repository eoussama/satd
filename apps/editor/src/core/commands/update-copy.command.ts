import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { listMeantBehind, updateMeant } from "../prefab/copies.helper.ts";



/**
 * @description
 * Bring the selected copies up to date with their prefabs, as one step
 */
export const updateCopyCommand: ICommand = {
  id: ECommand.UPDATE_COPY,
  title: "Bring up to date",
  words: "prefab, update, newer, sync, refresh, follow, component",
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => listMeantBehind().length > 0,
  run: updateMeant,
};
