import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";



/**
 * @description
 * Show the grid over the game's screen when it is hidden, and hide it when it is shown
 */
export const toggleGridCommand: ICommand = {
  id: ECommand.TOGGLE_GRID,
  title: t("commands.toggleGrid.grid"),
  words: t("commands.showHideLines"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+'"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useViewStore.getState().options[EViewOption.GRID],
  run: () => useViewStore.getState().toggleOption(EViewOption.GRID),
};
