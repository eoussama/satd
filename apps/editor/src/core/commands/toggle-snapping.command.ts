import type { ICommand } from "../types/command.type.ts";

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
  title: "Snapping",
  words: "snap, magnet, guides, stick",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+;"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useViewStore.getState().options[EViewOption.SNAPPING],
  run: () => useViewStore.getState().toggleOption(EViewOption.SNAPPING),
};
