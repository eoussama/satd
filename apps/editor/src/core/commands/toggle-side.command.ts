import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * Close the side panel when it is open, with the properties and the layers in it, and open it as it was left when it is closed.
 * Its shortcut is the one that shows and hides the side bar of the editors scripts are written in. The system and the browsers leave it to the page,
 * with what Firefox does with it kept from it, and B is in the same place on every keyboard with Latin letters, one hand away from Control and Command.
 */
export const toggleSideCommand: ICommand = {
  id: ECommand.TOGGLE_SIDE,
  title: t("commands.toggleSidePanel"),
  words: t("commands.showHideCloseOpenRightPanelSidebar"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+b"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => !useSettingsStore.getState().settings.panels[EPanel.SIDE].collapsed,
  run: () => useSettingsStore.getState().togglePanel(EPanel.SIDE),
};
