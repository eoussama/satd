import type { ICommand } from "../types/command.type.ts";

import { useTabsStore } from "../../state/tabs.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { closeOtherTabs } from "../tabs/closing.helper.ts";



/**
 * @description
 * Close the tabs of every project but the one that is on, until one of them is to stay
 */
export const closeOthersCommand: ICommand = {
  id: ECommand.CLOSE_OTHERS,
  title: "Close other projects",
  words: "close other tabs, close all but this one",
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: false,
  whileAway: true,
  repeats: false,
  isAvailable: () => useTabsStore.getState().tabs.length > 1,
  run: () => void closeOtherTabs(),
};
