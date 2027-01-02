import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { pasteFromClipboard } from "../clipboard/clipboard.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Paste the TextDraws the clipboard holds, as one step, and select them: at the pointer while it is over the canvas,
 * and where they were copied otherwise.
 * Its own shortcut is left to the browser, which then hands over what the clipboard holds without asking the user first.
 */
export const pasteCommand: ICommand = {
  id: ECommand.PASTE,
  title: t("common.paste"),
  words: t("commands.paste.clipboardInsert"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+v"],
  native: "mod+v",
  whileTyping: false,
  whileStart: true,
  repeats: false,
  isAvailable: () => true,
  run: () => void pasteFromClipboard(),
};
