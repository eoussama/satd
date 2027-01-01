import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useProjectStore } from "../../state/project.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { isPinned, pinTab } from "../tabs/pin.helper.ts";



/**
 * @description
 * Pin the tab that is on, or unpin it. A pinned tab stands before all others and stays until it is unpinned, whatever closes the others.
 */
export const pinTabCommand: ICommand = {
  id: ECommand.PIN_TAB,
  title: t("commands.pinTab.pinTab"),
  words: t("commands.unpinLockTabUnlockKeepOpenAlways"),
  group: ECommandGroup.VIEW,
  shortcuts: [],
  whileTyping: false,
  whileAway: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isPinned(),
  run: () => pinTab(useProjectStore.getState().id, !isPinned()),
};
