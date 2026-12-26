import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { beginTextDraw } from "./create.helper.ts";



/**
 * @description
 * Take up the tool that draws a sprite on the canvas, or put one where the menu of the canvas was opened
 */
export const newSpriteCommand: ICommand = {
  id: ECommand.NEW_SPRITE,
  title: "New sprite",
  words: "add, create, draw, image, picture, icon, texture, txd",
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["s"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => beginTextDraw(ETextDrawKind.SPRITE),
};
