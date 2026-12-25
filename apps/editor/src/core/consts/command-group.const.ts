import type { TCommandGroup } from "../enums/command-group.enum.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";



/**
 * @description
 * What each group of commands is called where the commands are listed
 */
export const COMMAND_GROUP_TITLES: Readonly<Record<TCommandGroup, string>> = {
  [ECommandGroup.FILE]: "File",
  [ECommandGroup.DOCUMENT]: "Document",
  [ECommandGroup.EDIT]: "Edit",
  [ECommandGroup.ARRANGE]: "Arrange",
  [ECommandGroup.VIEW]: "View",
  [ECommandGroup.TOOL]: "Tools",
};
