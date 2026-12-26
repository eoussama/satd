import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { sendBackward } from "../layers/reorder.helper.ts";



/**
 * @description
 * Move the selected TextDraws under the one before them in their scope, so that the game draws them before it, as one step
 */
export const sendBackwardCommand: ICommand = {
  id: ECommand.SEND_BACKWARD,
  title: "Send backward",
  words: "down, under, below, z order, layer",
  group: ECommandGroup.ARRANGE,
  shortcuts: ["mod+["],
  whileTyping: false,
  repeats: true,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const ids = readUnlocked();

    useDocumentStore.getState().change("Send backward", document => sendBackward(document, ids));
  },
};
