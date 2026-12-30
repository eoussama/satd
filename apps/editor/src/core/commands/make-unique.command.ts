import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { makeMeantUnique, readCopies } from "../prefab/copies.helper.ts";



/**
 * @description
 * Turn the selected copies into plain groups that follow nothing, as one step
 */
export const makeUniqueCommand: ICommand = {
  id: ECommand.MAKE_UNIQUE,
  title: "Make unique",
  words: "prefab, detach, unlink, break, own, plain group, component, instance",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+alt+b"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readCopies().length > 0,
  run: makeMeantUnique,
};
