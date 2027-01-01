import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { clearGuides, readGuideList } from "../guide/change.helper.ts";



/**
 * @description
 * Delete every guide of the project, as one step. The TextDraws and what is selected of them stay as they are.
 */
export const removeGuidesCommand: ICommand = {
  id: ECommand.REMOVE_GUIDES,
  title: t("commands.removeAllGuides"),
  words: t("commands.deleteTheGuidesClearTheGuidesGuide"),
  group: ECommandGroup.VIEW,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readGuideList().length > 0,
  run: clearGuides,
};
