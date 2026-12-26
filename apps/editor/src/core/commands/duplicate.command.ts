import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { duplicateTextDraws } from "../document/document.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { copyTraces } from "../document/trace.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Duplicate the selected TextDraws, as one step, and select the copies in their place.
 * The copies lie a little down and to the right of what they are copies of, and further on where there are copies already.
 */
export const duplicateCommand: ICommand = {
  id: ECommand.DUPLICATE,
  title: "Duplicate",
  words: "copy, clone",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+d"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { history, selection, change } = useDocumentStore.getState();
    const { textdraws } = history.present.state;
    const selected = new Set(selection);
    const places = textdraws.map(textdraw => textdraw.position);
    const offset = findFreeOffset(places, textdraws.filter(textdraw => selected.has(textdraw.id)).map(textdraw => textdraw.position), 1);
    const { document, copies, sources } = duplicateTextDraws(history.present.state, selection, offset);
    const made = new Set(copies);

    copyTraces(document.textdraws.filter(textdraw => made.has(textdraw.id)), sources);
    change("Duplicate", () => document, null, copies);
  },
};
