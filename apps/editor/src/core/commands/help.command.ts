import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useHelpStore } from "../../state/help.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { findCanvas } from "../utils/focus.ts";



/**
 * @description
 * Open the help beside the toolbox, where it was left, and close it again. Its key is the one that asks for help on most pages of the web.
 */
export const helpCommand: ICommand = {
  id: ECommand.HELP,
  title: t("common.help"),
  words: t("help.words"),
  group: ECommandGroup.VIEW,
  shortcuts: ["?"],
  whileTyping: false,
  whileStart: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useHelpStore.getState().isOpen,
  run: () => {
    const { close, isOpen, open } = useHelpStore.getState();

    if (isOpen) {
      close();
      findCanvas()?.focus({ preventScroll: true });
    }
    else {
      open();
    }
  },
};
