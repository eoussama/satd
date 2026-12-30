import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { bringToFront } from "../layers/reorder.helper.ts";



/**
 * @description
 * Move the selected TextDraws over all the others of their scope, so that the game draws them last, as one step
 */
export const bringToFrontCommand: ICommand = {
  id: ECommand.BRING_TO_FRONT,
  title: "Bring to front",
  words: "top, over, above, z order, layer",
  group: ECommandGroup.ARRANGE,
  shortcuts: ["]"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readUnlocked().length > 0,
  run: () => {
    const ids = readUnlocked();

    useDocumentStore.getState().change("Bring to front", document => bringToFront(document, ids));
  },
};
