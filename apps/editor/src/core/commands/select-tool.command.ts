import type { ICommand } from "../types/command.type.ts";

import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Have the pointer select, move and resize again: the hand tool is turned off, and a tool that is taken up to draw is put down.
 * What is selected stays so.
 */
export const selectToolCommand: ICommand = {
  id: ECommand.SELECT_TOOL,
  title: "Select tool",
  words: "move tool, pointer, arrow, cursor, stop drawing",
  group: ECommandGroup.TOOL,
  shortcuts: ["v"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useToolStore.getState().tool !== null || useViewStore.getState().hand,
  run: () => {
    const { hand, toggleHand } = useViewStore.getState();

    useToolStore.getState().take(null);

    if (hand) {
      toggleHand();
    }
  },
};
