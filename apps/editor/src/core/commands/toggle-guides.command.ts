import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";



/**
 * @description
 * Show the guides that were dragged out of the rulers when they are hidden, and hide them when they are shown. Hidden ones catch nothing.
 */
export const toggleGuidesCommand: ICommand = {
  id: ECommand.TOGGLE_GUIDES,
  title: t("commands.toggleGuides.guides"),
  words: t("commands.showHideGuideLinesRulerLines"),
  group: ECommandGroup.VIEW,
  shortcuts: ["shift+g"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useViewStore.getState().options[EViewOption.GUIDES],
  run: () => useViewStore.getState().toggleOption(EViewOption.GUIDES),
};
