import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";



/**
 * @description
 * Show the rulers along the top and the left of the stage when they are hidden, and hide them when they are shown
 */
export const toggleRulersCommand: ICommand = {
  id: ECommand.TOGGLE_RULERS,
  title: t("commands.toggleRulers.rulers"),
  words: t("commands.showHideMeasureUnits"),
  group: ECommandGroup.VIEW,
  shortcuts: ["shift+r"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useViewStore.getState().options[EViewOption.RULERS],
  run: () => useViewStore.getState().toggleOption(EViewOption.RULERS),
};
