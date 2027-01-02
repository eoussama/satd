import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { isDialogOpen, toggleDialog } from "../dialog/dialog.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";



/**
 * @description
 * Open the dialog that reads TextDraws from Pawn code, or close it when it is open.
 * Its shortcut runs while typing: it is one no field of the editor has a use for.
 */
export const importPawnCommand: ICommand = {
  id: ECommand.IMPORT_PAWN,
  title: t("common.importFromPawn"),
  words: t("commands.pasteCodeScriptPwnReadLoad"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+i"],
  whileTyping: true,
  whileStart: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isDialogOpen(EDialog.IMPORT_PAWN),
  run: () => toggleDialog(EDialog.IMPORT_PAWN),
};
