import type { TAxis } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { isTextFont } from "@satd/model";
import { EAxis } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { flipParts } from "../arrange/arrange.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { partByUnit } from "../group/unit.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { readMovable } from "../tool/subject.helper.ts";



/**
 * @description
 * Make the command that mirrors the selected sprites and model previews where they are, as one step, and a selected group as a whole:
 * what is in it changes sides. It is available while one of those is selected, since the game mirrors nothing else, and leaves the rest of the selection alone.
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
    words: "flip, reverse, turn over",
    group: ECommandGroup.ARRANGE,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: false,
    isAvailable: () => useDocumentStore.getState().selection.length > 0 && partByUnit(readMovable()).some(part => part.length > 1 || part.some(textdraw => !isTextFont(textdraw.font))),
    run: () => useDocumentStore.getState().change(title, document => flipParts(document, partByUnit(readMovable()), readScreenLayout(), axis)),
  };
}

/**
 * @description
 * The commands that mirror the selected sprites, model previews and groups: left for right, and top for bottom
 */
export const FLIP_COMMANDS: ReadonlyArray<ICommand> = [
  createFlip(ECommand.FLIP_HORIZONTALLY, "Mirror horizontally", "shift+h", EAxis.X),
  createFlip(ECommand.FLIP_VERTICALLY, "Mirror vertically", "shift+v", EAxis.Y),
];
