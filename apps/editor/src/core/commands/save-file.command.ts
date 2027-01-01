import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { takeTyped } from "../command-menu/field.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { saveProjectFile } from "../project/file.helper.ts";



/**
 * @description
 * Save the project as a file: back to the file it is tied to where the browser can write to it, and to a file the user
 * is asked for or handed otherwise. The browser keeps the project by itself, so this is for the file alone.
 * Its shortcut runs while typing, where it would otherwise have the browser save the page.
 */
export const saveFileCommand: ICommand = {
  id: ECommand.SAVE_FILE,
  title: t("commands.saveFile.saveFile"),
  words: t("commands.storeWriteKeep"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+s"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  run: () => {
    takeTyped();
    void saveProjectFile();
  },
};
