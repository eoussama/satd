import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { takeTyped } from "../command-menu/field.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { copyScript, hasScript } from "../export/file.helper.ts";



/**
 * @description
 * Copy the Pawn code the document is exported as to the clipboard, of what the panel and the dialog show it of
 */
export const copyAsPawnCommand: ICommand = {
  id: ECommand.COPY_AS_PAWN,
  title: t("commands.copyAsPawn"),
  words: t("commands.codeScriptPwnClipboard"),
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: true,
  repeats: false,
  isAvailable: hasScript,
  run: () => {
    takeTyped();
    void copyScript();
  },
};
