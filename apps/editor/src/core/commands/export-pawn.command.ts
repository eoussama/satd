import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { isDialogOpen, toggleDialog } from "../dialog/dialog.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";



/**
 * @description
 * Open the dialog that writes the project as Pawn code, or close it when it is open.
 * Its shortcut runs while typing, where it would otherwise put the caret in the search of the browser.
 */
export const exportPawnCommand: ICommand = {
  id: ECommand.EXPORT_PAWN,
  title: t("commands.exportToPawn"),
  words: t("commands.codeScriptPwnGenerateOutputSampOpen"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+e"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isDialogOpen(EDialog.EXPORT_PAWN),
  run: () => toggleDialog(EDialog.EXPORT_PAWN),
};
