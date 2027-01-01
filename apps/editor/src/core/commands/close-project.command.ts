import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useProjectStore } from "../../state/project.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { toProjectWord } from "../project/rename.helper.ts";
import { canCloseTab, closeTab } from "../tabs/closing.helper.ts";



/**
 * @description
 * Close the tab of the project or the prefab that is on. It stays among those the browser keeps, and what it cannot keep is asked about first.
 * Closing the only one leaves a new, empty project.
 *
 * Browsers close a tab of their own with mod+w, and no page has a say in that. This is the same letter with the keys the tabs of the editor have.
 */
export const closeProjectCommand: ICommand = {
  id: ECommand.CLOSE_PROJECT,
  title: t("commands.closeProject.closeProject"),
  toTitle: () => t(toProjectWord(useProjectStore.getState()) === "prefab" ? "project.closePrefab" : "project.closeProject"),
  words: t("commands.closeTabCloseFile"),
  group: ECommandGroup.FILE,
  shortcuts: ["alt+shift+w"],
  whileTyping: false,
  whileAway: true,
  repeats: false,
  isAvailable: canCloseTab,
  run: () => void closeTab(),
};
