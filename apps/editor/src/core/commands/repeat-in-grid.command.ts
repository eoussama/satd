import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { REPEAT_TITLE } from "../consts/repeat.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { askForGrid } from "../repeat/tool.helper.ts";



/**
 * @description
 * Repeat the selected TextDraws and groups that show in columns and rows, whose numbers are asked for over the canvas,
 * where the copies are seen from the start. All of it is one step once it is kept.
 */
export const repeatInGridCommand: ICommand = {
  id: ECommand.REPEAT_IN_GRID,
  title: REPEAT_TITLE,
  words: "array, tile, rows, columns, slots, inventory, shop, table, step and repeat, duplicate many",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+shift+d"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const { hidden, selection } = useDocumentStore.getState();

    return selection.some(id => !hidden.has(id));
  },
  run: askForGrid,
};
