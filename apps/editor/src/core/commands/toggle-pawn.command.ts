import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { isSheetShown, showSheet, toggleSheet } from "../panel/sheet.helper.ts";



/**
 * @description
 * Show the Pawn code beside the canvas, in the panel of the text, which is opened when it is closed. When the code shows already, close the panel.
 * With its shortcut a browser stops a page that is still loading at most, and every layout types a full stop without AltGr.
 * What is known to keep it is IBus 1.5.25 and 1.5.26, an input method of Linux: in a field that is typed in it opens a list of emoji.
 */
export const togglePawnCommand: ICommand = {
  id: ECommand.TOGGLE_PAWN,
  title: t("commands.togglePawnCode"),
  words: t("commands.showHideCloseOpenScriptSourceLive"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+."],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isSheetShown(useSettingsStore.getState().settings, ESheetTab.PAWN),
  run: () => isSheetShown(useSettingsStore.getState().settings, ESheetTab.PAWN) ? toggleSheet() : showSheet(ESheetTab.PAWN),
};
