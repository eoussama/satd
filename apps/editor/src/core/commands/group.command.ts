import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { canGroupSelection, groupSelection } from "../group/change.helper.ts";




/**
 * @description
 * Hold what is selected together in a new group, as one step, and select the group
 */
export const groupCommand: ICommand = {
  id: ECommand.GROUP,
  title: "Group",
  words: "together, hold, combine, folder, join, tie",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+g"],
  whileTyping: false,
  repeats: false,
  isAvailable: canGroupSelection,
  run: groupSelection,
};
