import type { TDirection } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { TNudge } from "../enums/nudge.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { EDirection } from "@satd/snap";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { canResize, resizeSelection } from "./resize.helper.ts";



/**
 * @description
 * Make a command that resizes what is selected one way by one amount.
 * It runs again and again while its key is held, and only while what is selected can be resized that way.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param direction - The way the far edge moves
 * @param amount - How far
 * @returns The command
 */
function createResize(id: TCommand, title: string, shortcut: string, direction: TDirection, amount: TNudge): ICommand {
  return {
    id,
    title,
    group: ECommandGroup.ARRANGE,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: true,
    isAvailable: () => canResize(direction),
    run: () => resizeSelection(direction, amount),
  };
}

/**
 * @description
 * The commands of the arrow keys with Control or Command, which resize what is selected a little: by the nudge of the settings,
 * and by the big nudge with Shift as well
 */
export const RESIZE_COMMANDS: ReadonlyArray<ICommand> = [
  createResize(ECommand.WIDEN, "Make wider", "mod+arrowright", EDirection.RIGHT, ENudge.SMALL),
  createResize(ECommand.NARROW, "Make narrower", "mod+arrowleft", EDirection.LEFT, ENudge.SMALL),
  createResize(ECommand.HEIGHTEN, "Make taller", "mod+arrowdown", EDirection.DOWN, ENudge.SMALL),
  createResize(ECommand.SHORTEN, "Make shorter", "mod+arrowup", EDirection.UP, ENudge.SMALL),
  createResize(ECommand.BIG_WIDEN, "Make much wider", "mod+shift+arrowright", EDirection.RIGHT, ENudge.BIG),
  createResize(ECommand.BIG_NARROW, "Make much narrower", "mod+shift+arrowleft", EDirection.LEFT, ENudge.BIG),
  createResize(ECommand.BIG_HEIGHTEN, "Make much taller", "mod+shift+arrowdown", EDirection.DOWN, ENudge.BIG),
  createResize(ECommand.BIG_SHORTEN, "Make much shorter", "mod+shift+arrowup", EDirection.UP, ENudge.BIG),
];
