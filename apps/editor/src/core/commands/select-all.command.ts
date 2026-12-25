import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Select every TextDraw of the document, in the order the document has them
 */
export const selectAllCommand: ICommand = {
  id: ECommand.SELECT_ALL,
  title: "Select all",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+a"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const { history, selection } = useDocumentStore.getState();

    return history.present.state.textdraws.length > selection.length;
  },
  run: () => {
    const { history, select } = useDocumentStore.getState();

    select(history.present.state.textdraws.map(textdraw => textdraw.id));
  },
};
