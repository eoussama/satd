import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Open the settings dialog on the section it showed last, or close it when it is open.
 * Its shortcut runs while typing: it is one no field has a use for.
 */
export const settingsCommand: ICommand = {
  id: ECommand.SETTINGS,
  title: t("common.settings"),
  words: t("common.preferencesOptionsConfiguration"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+,"],
  whileTyping: true,
  whileStart: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useDialogStore.getState().settings,
  run: () => {
    const { settings, openSettings, closeSettings } = useDialogStore.getState();

    if (settings) {
      closeSettings();
    }
    else {
      openSettings();
    }
  },
};
