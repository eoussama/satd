import type { ICommand } from "../types/command.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { isSheetShown, showSheet, toggleSheet } from "../panel/sheet.helper.ts";



/**
 * @description
 * Show the Pawn code beside the canvas, in the panel of the text, which is opened when it is closed. When the code shows already, close the panel.
 * Its shortcut is free: with it a browser stops a page that is still loading at most, no system keeps it, and every layout types a full stop without AltGr.
 */
export const togglePawnCommand: ICommand = {
  id: ECommand.TOGGLE_PAWN,
  title: "Toggle Pawn code",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+."],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isSheetShown(useSettingsStore.getState().settings, ESheetTab.PAWN),
  run: () => isSheetShown(useSettingsStore.getState().settings, ESheetTab.PAWN) ? toggleSheet() : showSheet(ESheetTab.PAWN),
};
