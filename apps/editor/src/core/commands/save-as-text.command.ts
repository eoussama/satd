import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { takeTyped } from "../command-menu/field.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { saveAsText } from "../sheet/file.helper.ts";



/**
 * @description
 * Save the text the document is written as to a file of its own
 */
export const saveAsTextCommand: ICommand = {
  id: ECommand.SAVE_AS_TEXT,
  title: t("commands.saveAsText"),
  words: t("commands.sourceTdsDownload"),
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  run: () => {
    takeTyped();
    void saveAsText();
  },
};
