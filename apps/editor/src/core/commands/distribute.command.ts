import type { TAxis } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { EAxis } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { distributeTextDraws } from "../arrange/arrange.helper.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { countArranged, readAlignTarget, readArranged } from "./arrange.helper.ts";



/**
 * @description
 * Make the command that spreads the selected TextDraws along an axis with gaps as wide as each other, as one step.
 * Among themselves it takes three, since the first and the last stay. Over the screen two go to its edges.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param axis - The axis it spreads them along
 * @returns The command
 */
function createDistribute(id: TCommand, title: string, shortcut: string, axis: TAxis): ICommand {
  return {
    id,
    title,
    words: t("commands.distributeSpreadGapsEvenlySpacing"),
    group: ECommandGroup.ARRANGE,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: false,
    isAvailable: () => countArranged() >= (readAlignTarget() === EAlignTarget.SCREEN ? 2 : 3),
    run: () => useDocumentStore.getState().change(title, document => distributeTextDraws(document, readArranged(), readScreenLayout(), axis, readAlignTarget())),
  };
}

/**
 * @description
 * The commands that spread the selected TextDraws, by what the game draws of each: from left to right, and from top to bottom
 */
export const DISTRIBUTE_COMMANDS: ReadonlyArray<ICommand> = [
  createDistribute(ECommand.DISTRIBUTE_HORIZONTALLY, t("commands.spaceOutHorizontally"), "alt+shift+h", EAxis.X),
  createDistribute(ECommand.DISTRIBUTE_VERTICALLY, t("commands.spaceOutVertically"), "alt+shift+v", EAxis.Y),
];
