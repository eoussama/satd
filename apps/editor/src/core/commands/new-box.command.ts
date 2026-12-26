import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { addNewTextDraw } from "./create.helper.ts";



/**
 * @description
 * Add a box to the document, in the middle of what the camera shows, as one step, and select it
 */
export const newBoxCommand: ICommand = {
  id: ECommand.NEW_BOX,
  title: "New box",
  words: "add, create, rectangle, shape, panel",
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["b"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => addNewTextDraw(ETextDrawKind.BOX),
};
