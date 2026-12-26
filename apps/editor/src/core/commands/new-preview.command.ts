import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { addNewTextDraw } from "./create.helper.ts";



/**
 * @description
 * Add a model preview to the document, in the middle of what the camera shows, as one step, and select it
 */
export const newPreviewCommand: ICommand = {
  id: ECommand.NEW_PREVIEW,
  title: "New model preview",
  words: "add, create, vehicle, car, skin, weapon, object, 3d",
  group: ECommandGroup.DOCUMENT,
  shortcuts: ["m"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => addNewTextDraw(ETextDrawKind.PREVIEW),
};
