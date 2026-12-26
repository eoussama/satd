import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { openProjectFile } from "../project/batch.helper.ts";



/**
 * @description
 * Ask the user for project files, and show the project of the first as one of those the browser keeps. The others are added to them.
 * Its shortcut runs while typing, where it would otherwise have the browser open a file of its own.
 */
export const openFileCommand: ICommand = {
  id: ECommand.OPEN_FILE,
  title: "Open file",
  words: "load, browse, open project",
  group: ECommandGroup.FILE,
  shortcuts: ["mod+o"],
  whileTyping: true,
  whileAway: true,
  repeats: false,
  isAvailable: () => true,
  run: () => void openProjectFile(),
};
