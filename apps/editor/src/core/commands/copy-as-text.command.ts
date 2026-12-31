import type { ICommand } from "../types/command.type.ts";

import { takeTyped } from "../command-menu/field.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { copyAsText } from "../sheet/file.helper.ts";



/**
 * @description
 * Copy the whole text the document is written as to the clipboard
 */
export const copyAsTextCommand: ICommand = {
  id: ECommand.COPY_AS_TEXT,
  title: "Copy as text",
  words: "source, tds, clipboard",
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  run: () => {
    takeTyped();
    void copyAsText();
  },
};
