import type { TCommand } from "../enums/command.enum.ts";

import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * How many of the tabs that were closed can be opened again. What the window has of each stays with it, its whole history included.
 */
export const CLOSED_TABS_KEPT = 10;

/**
 * @description
 * The commands that go to a tab by its place, from the first tab to the eighth
 */
export const PLACE_COMMANDS: ReadonlyArray<TCommand> = [
  ECommand.PROJECT_1,
  ECommand.PROJECT_2,
  ECommand.PROJECT_3,
  ECommand.PROJECT_4,
  ECommand.PROJECT_5,
  ECommand.PROJECT_6,
  ECommand.PROJECT_7,
  ECommand.PROJECT_8,
];
