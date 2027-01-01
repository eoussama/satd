import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { askSheetKeys, isSheetShown, showSheet, toggleSheet } from "../panel/sheet.helper.ts";



/**
 * @description
 * Show the document as text beside the canvas, in the panel it shares with the Pawn code, which is opened when it is closed.
 * When the text shows already, close the panel. Opened with the keys, the text is there to be typed in at once.
 */
export const toggleSheetCommand: ICommand = {
  id: ECommand.TOGGLE_SHEET,
  title: t("commands.toggleTextPanel"),
  words: t("commands.showHideCloseOpenSourceCodeTds"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+j"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT),
  run: () => isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT) ? toggleSheet() : showSheet(ESheetTab.TEXT),
  takeKeys: askSheetKeys,
};
