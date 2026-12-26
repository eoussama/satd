import type { ICommand } from "../types/command.type.ts";

import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Turn the hand tool on when it is off, and off when it is on. With it on, a drag pans the canvas, by the mouse or by one finger.
 */
export const handToolCommand: ICommand = {
  id: ECommand.HAND_TOOL,
  title: "Hand tool",
  words: "pan, move the canvas, drag",
  group: ECommandGroup.TOOL,
  shortcuts: ["h"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useViewStore.getState().hand,
  run: () => useViewStore.getState().toggleHand(),
};
