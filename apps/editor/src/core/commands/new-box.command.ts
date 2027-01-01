import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { beginTextDraw } from "./create.helper.ts";



/**
 * @description
 * Take up the tool that draws a box on the canvas, or put one where the menu of the canvas was opened
 */
export const newBoxCommand: ICommand = {
  id: ECommand.NEW_BOX,
  title: t("commands.newBox.newBox"),
  words: t("commands.addCreateDrawRectangleShapePanel"),
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["b"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => beginTextDraw(ETextDrawKind.BOX),
};
