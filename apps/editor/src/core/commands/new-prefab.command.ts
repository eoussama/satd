import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { beginTextDraw } from "./create.helper.ts";



/**
 * @description
 * Take up the tool that puts a prefab on the canvas, or put the one that was picked last where the menu of the canvas was opened.
 * While there is no prefab yet, what picks one says how one is made.
 */
export const newPrefabCommand: ICommand = {
  id: ECommand.NEW_PREFAB,
  title: t("commands.addAPrefab"),
  words: t("commands.putInsertPlaceNewCopyInstanceComponent"),
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["p"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => beginTextDraw(EToolKind.PREFAB),
};
