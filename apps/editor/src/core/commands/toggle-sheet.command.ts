import type { ICommand } from "../types/command.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { askSheetKeys, toggleSheet } from "../panel/sheet.helper.ts";



/**
 * @description
 * Collapse the panel that shows the document as text when it is open, and open it when it is collapsed, on the tab it was left on.
 * Opened with the keys, the text is there to be typed in at once.
 */
export const toggleSheetCommand: ICommand = {
  id: ECommand.TOGGLE_SHEET,
  title: "Toggle text panel",
  words: "show, hide, close, open, source, code, tds, dsl",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+j"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => !useSettingsStore.getState().settings.panels[EPanel.SHEET].collapsed,
  run: toggleSheet,
  takeKeys: askSheetKeys,
};
