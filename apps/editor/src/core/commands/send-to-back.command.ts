import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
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
  group: ECommandGroup.ARRANGE,
  shortcuts: ["["],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { selection, change } = useDocumentStore.getState();

    change("Send to back", document => sendToBack(document, selection));
  },
};
