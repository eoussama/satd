import type { TAxis } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { isTextFont } from "@satd/model";
import { EAxis } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { flipTextDraws } from "../arrange/arrange.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { readMovable } from "../tool/subject.helper.ts";



/**
 * @description
 * Make the command that mirrors the selected sprites and model previews where they are, as one step.
 * It is available while one of them is selected, since the game mirrors nothing else, and leaves the rest of the selection alone.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param axis - The axis it mirrors them on
 * @returns The command
 */
function createFlip(id: TCommand, title: string, shortcut: string, axis: TAxis): ICommand {
  return {
    id,
    title,
    words: "mirror, reverse, turn over",
    group: ECommandGroup.ARRANGE,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: false,
    isAvailable: () => useDocumentStore.getState().selection.length > 0 && readMovable().some(textdraw => !isTextFont(textdraw.font)),
    run: () => {
      const ids = readMovable().map(textdraw => textdraw.id);

      useDocumentStore.getState().change(title, document => flipTextDraws(document, ids, axis));
    },
  };
}

/**
 * @description
 * The commands that mirror the selected sprites and model previews: left for right, and top for bottom
 */
export const FLIP_COMMANDS: ReadonlyArray<ICommand> = [
  createFlip(ECommand.FLIP_HORIZONTALLY, "Flip horizontally", "shift+h", EAxis.X),
  createFlip(ECommand.FLIP_VERTICALLY, "Flip vertically", "shift+v", EAxis.Y),
];
