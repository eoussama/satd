import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { toggleMenu } from "../command-menu/toggle.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Open the command menu, which has everything the editor does and sets, or close it when it is open.
 * Its shortcut runs while typing, in a field, in the text of the document and in the menu itself. It is free there: the field of code
 * does nothing with it, and gives Control and K a use on a Mac alone, where the shortcut is Command and K.
 * Chrome and Firefox go to their own search with it on Windows and Linux, and leave it to a page that takes it.
 */
export const commandMenuCommand: ICommand = {
  id: ECommand.COMMAND_MENU,
  title: t("common.commandMenu"),
  words: t("commands.commandPaletteSearchFind"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+k"],
  whileTyping: true,
  whileStart: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => useDialogStore.getState().menu,
  run: toggleMenu,
};
