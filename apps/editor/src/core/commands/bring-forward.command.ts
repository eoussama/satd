import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { bringForward } from "../layers/reorder.helper.ts";



/**
 * @description
 * Move the selected TextDraws over the next one of their scope, so that the game draws them after it, as one step
 */
export const bringForwardCommand: ICommand = {
  id: ECommand.BRING_FORWARD,
  title: "Bring forward",
  group: ECommandGroup.ARRANGE,
  shortcuts: ["mod+]"],
  whileTyping: false,
  repeats: true,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { selection, change } = useDocumentStore.getState();

    change("Bring forward", document => bringForward(document, selection));
  },
};
