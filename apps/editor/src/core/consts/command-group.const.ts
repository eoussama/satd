import type { TCommandGroup } from "../enums/command-group.enum.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";



/**
 * @description
 * What each group of commands is called where the commands are listed
 */
export const COMMAND_GROUP_TITLES: Readonly<Record<TCommandGroup, string>> = {
  [ECommandGroup.FILE]: t("common.file"),
  [ECommandGroup.DOCUMENT]: t("common.document"),
  [ECommandGroup.EDIT]: t("common.edit"),
  [ECommandGroup.ARRANGE]: t("common.arrange"),
  [ECommandGroup.VIEW]: t("common.view"),
  [ECommandGroup.TOOL]: t("common.tools"),
};
