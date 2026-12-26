import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { newProject } from "../project/session.helper.ts";



/**
 * @description
 * Leave the project being edited for a new, empty one. The project that is left stays among those the browser keeps.
 * Its shortcut is not the one of every desktop editor, which a browser keeps for a new window.
 */
export const newProjectCommand: ICommand = {
  id: ECommand.NEW_PROJECT,
  title: "New project",
  words: "create, start, blank, empty",
  group: ECommandGroup.FILE,
  shortcuts: ["mod+alt+n"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => void newProject(),
};
