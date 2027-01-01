import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useTabsStore } from "../../state/tabs.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { reopenTab } from "../tabs/closing.helper.ts";



/**
 * @description
 * Open the project again whose tab was closed last, in its place and with its history while the window still has it
 *
 * Browsers open a tab of their own again with mod+shift+t, and Chrome goes to its own bar with alt+shift+t. This is the key that undoes, with those the tabs have.
 */
export const reopenProjectCommand: ICommand = {
  id: ECommand.REOPEN_PROJECT,
  title: t("commands.reopenClosedProject"),
  words: t("commands.reopenClosedTabUndoCloseRestoreBring"),
  group: ECommandGroup.FILE,
  shortcuts: ["alt+shift+z"],
  whileTyping: false,
  whileAway: true,
  repeats: false,
  isAvailable: () => useTabsStore.getState().closed.length > 0,
  run: () => void reopenTab(),
};
