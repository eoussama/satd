import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { canMakePrefab, makePrefab } from "../prefab/make.helper.ts";



/**
 * @description
 * Make a prefab of the group that is selected, or of what is, which becomes the first copy of it
 */
export const makePrefabCommand: ICommand = {
  id: ECommand.MAKE_PREFAB,
  title: t("commands.makeAPrefab"),
  words: t("commands.componentSymbolSaveReuseLibraryAssetGroup"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+alt+k"],
  whileTyping: false,
  repeats: false,
  isAvailable: canMakePrefab,
  run: () => void makePrefab(),
};
