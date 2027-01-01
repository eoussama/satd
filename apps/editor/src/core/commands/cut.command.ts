import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { cutSelection } from "../clipboard/clipboard.helper.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Copy the selected TextDraws that are not locked to the clipboard and take them out of the document, as one step
 */
export const cutCommand: ICommand = {
  id: ECommand.CUT,
  title: t("commands.cut.cut"),
  words: t("commands.clipboardTakeOut"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+x"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readUnlocked().length > 0,
  run: () => void cutSelection(),
};
