import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { takeTyped } from "../command-menu/field.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { canShare, copyLink } from "../link/share.helper.ts";



/**
 * @description
 * Copy a link to the screen, which opens it as a project in the editor of whoever has it. There is nothing to copy of an empty screen.
 */
export const copyLinkCommand: ICommand = {
  id: ECommand.COPY_LINK,
  title: t("link.copyLink"),
  words: t("link.words"),
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: true,
  repeats: false,
  isAvailable: canShare,
  run: () => {
    takeTyped();
    void copyLink();
  },
};
