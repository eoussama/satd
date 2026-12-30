import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { listMeantOwn, putBackOn } from "../prefab/copies.helper.ts";



/**
 * @description
 * Have all that was changed on the selected copies be as the prefab has it again, as one step
 */
export const putBackCommand: ICommand = {
  id: ECommand.PUT_BACK,
  title: "Put back what was changed",
  words: "prefab, reset, restore, overrides, changes, component, as the original",
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => listMeantOwn().length > 0,
  run: () => putBackOn(listMeantOwn()),
};
