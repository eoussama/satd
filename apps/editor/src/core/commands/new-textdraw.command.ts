import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { addNewTextDraw } from "./create.helper.ts";



/**
 * @description
 * Add a text TextDraw to the document, in the middle of what the camera shows, as one step, and select it
 */
export const newTextDrawCommand: ICommand = {
  id: ECommand.NEW_TEXTDRAW,
  title: "New text",
  words: "add, create, label, textdraw",
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["t"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => addNewTextDraw(ETextDrawKind.TEXT),
};
