import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { addNewTextDraw } from "./create.helper.ts";



/**
 * @description
 * Add a sprite to the document, in the middle of what the camera shows, as one step, and select it
 */
export const newSpriteCommand: ICommand = {
  id: ECommand.NEW_SPRITE,
  title: "New sprite",
  words: "add, create, image, picture, icon, texture, txd",
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["s"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => addNewTextDraw(ETextDrawKind.SPRITE),
};
