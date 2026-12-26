import type { ICommand } from "../types/command.type.ts";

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
  title: "New box",
  words: "add, create, draw, rectangle, shape, panel",
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["b"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => beginTextDraw(ETextDrawKind.BOX),
};
