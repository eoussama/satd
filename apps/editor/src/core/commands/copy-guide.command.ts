import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { copyGuide } from "../sheet/file.helper.ts";



/**
 * @description
 * Copy the guide that tells an AI chat how to write a screen as text to the clipboard, with the text of the document once it has a TextDraw
 */
export const copyGuideCommand: ICommand = {
  id: ECommand.COPY_GUIDE,
  title: t("commands.copyGuideForAiChats"),
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: true,
  whileStart: true,
  repeats: false,
  isAvailable: () => true,
  run: () => void copyGuide(),
};
