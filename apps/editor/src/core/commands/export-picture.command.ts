import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { isDialogOpen, toggleDialog } from "../dialog/dialog.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";



/**
 * @description
 * Open the dialog that exports the game's screen as a picture, or close it when it is open. It is available without the game's files too:
 * the dialog then says that there is nothing true to paint, and points at them.
 * Its shortcut runs while typing: it is one no field has a use for.
 */
export const exportPictureCommand: ICommand = {
  id: ECommand.EXPORT_PICTURE,
  title: t("commands.exportAsAPicture"),
  words: t("commands.imagePngScreenshotRender"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+shift+e"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isDialogOpen(EDialog.EXPORT_PICTURE),
  run: () => toggleDialog(EDialog.EXPORT_PICTURE),
};
