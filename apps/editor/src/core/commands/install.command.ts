import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useAppStore } from "../../state/app.state.ts";
import { promptInstall } from "../app/install.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Install the editor as an app, with a window and an icon of its own: the browser asks the user, in a dialog of its own.
 * It is available while the browser offers to, which only some do and none does once the editor is installed.
 * Where it is not available it is not shown at all: nothing can be done about it from the page.
 * It starts with no shortcut.
 */
export const installCommand: ICommand = {
  id: ECommand.INSTALL,
  title: t("commands.install.installSatd"),
  words: t("commands.appDesktopOffline"),
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: false,
  whileStart: true,
  repeats: false,
  isAvailable: () => useAppStore.getState().installable,
  run: () => void promptInstall(),
};
