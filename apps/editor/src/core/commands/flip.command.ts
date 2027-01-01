import type { TAxis } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { isTextFont } from "@satd/model";
import { EAxis } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { flipParts } from "../arrange/arrange.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { findHeld, partByUnit } from "../group/unit.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { readMovable } from "../tool/subject.helper.ts";



/**
 * @description
 * Read what is mirrored of what is selected, thing by thing. What is ready-made has nothing in it to mirror, and stays as it is where it is selected by itself.
 *
 * @returns The TextDraws of each thing, those that are locked left out
 */
function readMirrored(): ReturnType<typeof partByUnit> {
  const { history, selectedGroups } = useDocumentStore.getState();
  const { state } = history.present;
  const pieces = findHeld(state, state.groups.filter(({ id, piece }) => piece !== undefined && selectedGroups.includes(id)).map(({ id }) => id));

  return partByUnit(readMovable().filter(({ id }) => !pieces.has(id)));
}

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
    words: t("commands.flipReverseTurnOver"),
    group: ECommandGroup.ARRANGE,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: false,
    isAvailable: () => useDocumentStore.getState().selection.length > 0 && readMirrored().some(part => part.length > 1 || part.some(textdraw => !isTextFont(textdraw.font))),
    run: () => useDocumentStore.getState().change(title, document => flipParts(document, readMirrored(), readScreenLayout(), axis)),
  };
}

/**
 * @description
 * The commands that mirror the selected sprites, model previews and groups: left for right, and top for bottom
 */
export const FLIP_COMMANDS: ReadonlyArray<ICommand> = [
  createFlip(ECommand.FLIP_HORIZONTALLY, t("commands.flip.mirrorHorizontally"), "shift+h", EAxis.X),
  createFlip(ECommand.FLIP_VERTICALLY, t("commands.flip.mirrorVertically"), "shift+v", EAxis.Y),
];
