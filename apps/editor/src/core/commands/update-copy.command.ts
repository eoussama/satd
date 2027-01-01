import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { listMeantBehind, updateMeant } from "../prefab/copies.helper.ts";



/**
 * @description
 * Bring the selected copies up to date with their prefabs, as one step
 */
export const updateCopyCommand: ICommand = {
  id: ECommand.UPDATE_COPY,
  title: t("commands.bringUpToDate"),
  words: t("commands.prefabUpdateNewerSyncRefreshFollowComponent"),
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => listMeantBehind().length > 0,
  run: updateMeant,
};
