import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { openProjectFile } from "../project/session.helper.ts";



/**
 * @description
 * Ask the user for a project file, and show its project as one of those the browser keeps.
 * Its shortcut runs while typing, where it would otherwise have the browser open a file of its own.
 */
export const openFileCommand: ICommand = {
  id: ECommand.OPEN_FILE,
  title: "Open file",
  group: ECommandGroup.FILE,
  shortcuts: ["mod+o"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  run: () => void openProjectFile(),
};
