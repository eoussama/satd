import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { createNewTextDraw } from "../textdraw/textdraw.helper.ts";
import { createId } from "../utils/id.ts";



/**
 * @description
 * Add a text TextDraw to the document, in the middle of the screen, as one step, and select it
 */
export const newTextDrawCommand: ICommand = {
  id: ECommand.NEW_TEXTDRAW,
  title: "New TextDraw",
  group: ECommandGroup.DOCUMENT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => {
    const { change, select } = useDocumentStore.getState();
    const id = createId();

    change("Add TextDraw", document => addTextDraw(document, createNewTextDraw(document, id)));
    select([id]);
  },
};
