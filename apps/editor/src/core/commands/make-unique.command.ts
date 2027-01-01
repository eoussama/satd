import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { makeMeantUnique, readCopies } from "../prefab/copies.helper.ts";



/**
 * @description
 * Turn the selected copies into plain groups that follow nothing, as one step
 */
export const makeUniqueCommand: ICommand = {
  id: ECommand.MAKE_UNIQUE,
  title: t("commands.makeUnique.makeUnique"),
  words: t("commands.prefabDetachUnlinkBreakOwnPlainGroup"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+alt+b"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readCopies().length > 0,
  run: makeMeantUnique,
};
