import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { openProjectFile } from "../project/handed.helper.ts";



/**
 * @description
 * Ask the user for project files, and open the project of each on a tab of its own, with the first of them on.
 * Its shortcut runs while typing, where it would otherwise have the browser open a file of its own.
 */
export const openFileCommand: ICommand = {
  id: ECommand.OPEN_FILE,
  title: t("commands.openFile.openFile"),
  words: t("commands.loadBrowseOpenProject"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+o"],
  whileTyping: true,
  whileAway: true,
  repeats: false,
  isAvailable: () => true,
  run: () => void openProjectFile(),
};
