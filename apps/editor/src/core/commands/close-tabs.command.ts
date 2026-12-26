import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { closeSavedTabs, closeTabs, listBeside, listSaved } from "../tabs/closing.helper.ts";



/**
 * @description
 * Make a command that closes several tabs at once. The pinned ones stay.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param words - What else it is called
 * @param list - Lists the projects whose tabs it closes, as they are now
 * @param close - Closes them. One after the other, until one of them is to stay, unless given.
 * @returns The command
 */
function createClose(id: TCommand, title: string, words: string, list: () => ReadonlyArray<string>, close: () => Promise<void> = async () => closeTabs(list())): ICommand {
  return {
    id,
    title,
    words,
    group: ECommandGroup.FILE,
    shortcuts: [],
    whileTyping: false,
    whileAway: true,
    repeats: false,
    isAvailable: () => list().length > 0,
    run: () => void close(),
  };
}

/**
 * @description
 * The commands that close several tabs: those of every project but the one that is on, those on either side of it, and those that lose nothing by it
 */
export const CLOSE_TABS_COMMANDS: ReadonlyArray<ICommand> = [
  createClose(ECommand.CLOSE_OTHERS, "Close other projects", "close other tabs, close all but this one", () => listBeside(() => true)),
  createClose(ECommand.CLOSE_LEFT, "Close projects to the left", "close tabs to the left, close all before this one", () => listBeside((place, on) => place < on)),
  createClose(ECommand.CLOSE_RIGHT, "Close projects to the right", "close tabs to the right, close all after this one", () => listBeside((place, on) => place > on)),
  createClose(ECommand.CLOSE_SAVED, "Close saved projects", "close all saved tabs, close unchanged", listSaved, closeSavedTabs),
];
