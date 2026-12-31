import type { ICommand } from "../types/command.type.ts";

import { takeTyped } from "../command-menu/field.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { downloadScript, hasScript } from "../export/file.helper.ts";



/**
 * @description
 * Download the Pawn code the document is exported as, as a .pwn file named after the project
 */
export const downloadAsPawnCommand: ICommand = {
  id: ECommand.DOWNLOAD_AS_PAWN,
  title: "Download as Pawn",
  words: "save, code, script, pwn",
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: true,
  repeats: false,
  isAvailable: hasScript,
  run: () => {
    takeTyped();
    void downloadScript();
  },
};
