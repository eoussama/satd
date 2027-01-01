import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Turn the hand tool on when it is off, and off when it is on. With it on, a drag pans the canvas, by the mouse or by one finger,
 * and a tool that is taken up is put down.
 */
export const handToolCommand: ICommand = {
  id: ECommand.HAND_TOOL,
  title: t("commands.handTool.handTool"),
  words: t("commands.panMoveTheCanvasDrag"),
  group: ECommandGroup.TOOL,
  shortcuts: ["h"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useViewStore.getState().hand,
  run: () => {
    useToolStore.getState().take(null);
    useViewStore.getState().toggleHand();
  },
};
