import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { sendToBack } from "../layers/reorder.helper.ts";



/**
 * @description
 * Move the selected TextDraws under all the others of their scope, so that the game draws them first, as one step
 */
export const sendToBackCommand: ICommand = {
  id: ECommand.SEND_TO_BACK,
  title: "Send to back",
  words: "bottom, under, below, z order, layer",
  group: ECommandGroup.ARRANGE,
  shortcuts: ["["],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const ids = readUnlocked();

    useDocumentStore.getState().change("Send to back", document => sendToBack(document, ids));
  },
};
