import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { takeTyped } from "../command-menu/field.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { saveProjectFile } from "../project/file.helper.ts";



/**
 * @description
 * Save the project as a new file, whatever file it is tied to, and tie it to the new one
 */
export const saveFileAsCommand: ICommand = {
  id: ECommand.SAVE_FILE_AS,
  title: t("commands.saveFileAs"),
  words: t("commands.saveAsSaveACopyStoreWrite"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+shift+s"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  run: () => {
    takeTyped();
    void saveProjectFile(true);
  },
};
