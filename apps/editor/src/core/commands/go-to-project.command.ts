import type { TNullable } from "@eoussama/core";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";
import type { ITab } from "../types/tab.type.ts";

import { t } from "@satd/language";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { PLACE_COMMANDS } from "../consts/tab.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { goToTab } from "../tabs/going.helper.ts";



/**
 * @description
 * Make a command that goes to the tab at a place of the strip.
 *
 * Browsers go to their own tabs with mod and a digit, and on Linux with Alt and a digit as well. With Alt and Shift the digits are free everywhere.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param words - What else it is called
 * @param digit - The digit of the shortcut it starts with
 * @param find - Finds the tab among those there are
 * @returns The command
 */
function createGoTo(id: TCommand, title: string, words: string, digit: number, find: (tabs: ReadonlyArray<ITab>) => ITab | undefined): ICommand {
  /**
   * @description
   * Find the project it goes to now
   *
   * @returns The tab of the project, or null when there is none there or it is on already
   */
  const read = (): TNullable<ITab> => {
    const { tabs } = useTabsStore.getState();
    const tab = find(tabs);

    return tab === undefined || tabs.length === 1 || tab.id === useProjectStore.getState().id ? null : tab;
  };

  return {
    id,
    title,
    words,
    group: ECommandGroup.VIEW,
    shortcuts: [`alt+shift+${digit}`],
    whileTyping: false,
    whileAway: true,
    repeats: false,
    isAvailable: () => read() !== null,
    run: () => void goToTab(read()?.id ?? ""),
  };
}

/**
 * @description
 * How each place of the strip is called in words, from the first
 */
const ORDINALS: ReadonlyArray<string> = [t("commands.goToProject.first"), t("commands.goToProject.second"), t("commands.goToProject.third"), t("commands.goToProject.fourth"), t("commands.goToProject.fifth"), t("commands.goToProject.sixth"), t("commands.goToProject.seventh"), t("commands.goToProject.eighth")];

/**
 * @description
 * The commands that go to a tab by its place: each of the first eight, and the last one however many there are
 */
export const GO_TO_PROJECT_COMMANDS: ReadonlyArray<ICommand> = [
  ...PLACE_COMMANDS.map((id, index) => createGoTo(id, t("commands.goToProjectNumber", { number: index + 1 }), t("commands.ordinalTab", { ordinal: ORDINALS[index]!, number: index + 1 }), index + 1, tabs => tabs[index])),
  createGoTo(ECommand.LAST_PROJECT, t("commands.goToTheLastProject"), t("commands.goToProject.lastTab"), 9, tabs => tabs.at(-1)),
];
