import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { canCloseTab, closeTab } from "../tabs/closing.helper.ts";



/**
 * @description
 * Close the tab of the project that is on. The project stays among those the browser keeps, and what it cannot keep is asked about first.
 * Closing the only one leaves a new, empty project.
 *
 * Browsers close a tab of their own with mod+w, and no page has a say in that. This is the same letter with the keys the tabs of the editor have.
 */
export const closeProjectCommand: ICommand = {
  id: ECommand.CLOSE_PROJECT,
  title: "Close project",
  words: "close tab, close file",
  group: ECommandGroup.FILE,
  shortcuts: ["alt+shift+w"],
  whileTyping: false,
  whileAway: true,
  repeats: false,
  isAvailable: canCloseTab,
  run: () => void closeTab(),
};
