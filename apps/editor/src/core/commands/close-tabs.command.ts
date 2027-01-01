import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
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
  createClose(ECommand.CLOSE_OTHERS, t("commands.closeOtherProjects"), t("commands.closeOtherTabsCloseAllButThis"), () => listBeside(() => true)),
  createClose(ECommand.CLOSE_LEFT, t("commands.closeProjectsToTheLeft"), t("commands.closeTabsToTheLeftCloseAll"), () => listBeside((place, on) => place < on)),
  createClose(ECommand.CLOSE_RIGHT, t("commands.closeProjectsToTheRight"), t("commands.closeTabsToTheRightCloseAll"), () => listBeside((place, on) => place > on)),
  createClose(ECommand.CLOSE_SAVED, t("commands.closeSavedProjects"), t("commands.closeAllSavedTabsCloseUnchanged"), listSaved, closeSavedTabs),
];
