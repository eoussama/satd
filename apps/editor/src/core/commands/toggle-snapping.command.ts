import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";



/**
 * @description
 * Turn snapping on when it is off, and off when it is on
 */
export const toggleSnappingCommand: ICommand = {
  id: ECommand.TOGGLE_SNAPPING,
  title: t("commands.toggleSnapping.snapping"),
  words: t("commands.snapMagnetGuidesStick"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+;"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useViewStore.getState().options[EViewOption.SNAPPING],
  run: () => useViewStore.getState().toggleOption(EViewOption.SNAPPING),
};
