import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { toggleColorTool } from "../sample/tool.helper.ts";



/**
 * @description
 * Take up the tool that takes a color from the screen for what is selected, or copies it where nothing is, or put it down where it is taken up already.
 * It is put down by itself once a color was taken.
 */
export const colorToolCommand: ICommand = {
  id: ECommand.COLOR_TOOL,
  title: t("commands.colorTool.colorPicker"),
  words: t("commands.eyedropperDropperPipetteSampleTakeAColor"),
  group: ECommandGroup.TOOL,
  shortcuts: ["i"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => toggleColorTool(),
};
