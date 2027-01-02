import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { takeTyped } from "../command-menu/field.helper.ts";
import { isDialogOpen, toggleDialog } from "../dialog/dialog.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { canShare } from "../link/share.helper.ts";



/**
 * @description
 * Open the dialog that copies a link which opens with a password only, or close it when it is open
 */
export const copyLockedLinkCommand: ICommand = {
  id: ECommand.COPY_LOCKED_LINK,
  title: t("link.copyLinkWithAPassword"),
  words: t("link.wordsOfALock"),
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: true,
  repeats: false,
  isAvailable: canShare,
  isActive: () => isDialogOpen(EDialog.LOCK_LINK),
  run: () => {
    takeTyped();
    toggleDialog(EDialog.LOCK_LINK);
  },
};
