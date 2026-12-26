import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { startProject } from "../project/session.helper.ts";



/**
 * @description
 * Start a new, empty project on a tab of its own. The project that was on stays open, unless it was a new one nobody touched.
 * Its shortcut is not the one of every desktop editor, which a browser keeps for a new window.
 */
export const newProjectCommand: ICommand = {
  id: ECommand.NEW_PROJECT,
  title: "New project",
  words: "create, start, blank, empty",
  group: ECommandGroup.FILE,
  shortcuts: ["mod+alt+n"],
  whileTyping: false,
  whileAway: true,
  repeats: false,
  isAvailable: () => true,
  run: () => startProject(),
};
