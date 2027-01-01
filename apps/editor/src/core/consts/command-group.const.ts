import type { TCommandGroup } from "../enums/command-group.enum.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";



/**
 * @description
 * What each group of commands is called where the commands are listed
 */
export const COMMAND_GROUP_TITLES: Readonly<Record<TCommandGroup, string>> = {
  [ECommandGroup.FILE]: t("commandGroup.file"),
  [ECommandGroup.DOCUMENT]: t("commandGroup.document"),
  [ECommandGroup.EDIT]: t("commandGroup.edit"),
  [ECommandGroup.ARRANGE]: t("commandGroup.arrange"),
  [ECommandGroup.VIEW]: t("commandGroup.view"),
  [ECommandGroup.TOOL]: t("commandGroup.tools"),
};
