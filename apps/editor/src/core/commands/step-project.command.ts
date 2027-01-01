import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useTabsStore } from "../../state/tabs.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { stepTab } from "../tabs/going.helper.ts";



/**
 * @description
 * Make a command that goes to a tab beside the one that is on, and around at the ends.
 *
 * The keys browsers go through their own tabs with are theirs, on every system: mod+tab, mod+page up and down, mod+alt with the arrows,
 * and mod+shift with the brackets. The arrows with Alt and Shift are free in Chrome, Safari and Firefox, and in the editor as an app.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param words - What else it is called
 * @param shortcut - The shortcut it starts with
 * @param step - Which way it goes
 * @returns The command
 */
function createStep(id: TCommand, title: string, words: string, shortcut: string, step: 1 | -1): ICommand {
  return {
    id,
    title,
    words,
    group: ECommandGroup.VIEW,
    shortcuts: [shortcut],
    whileTyping: false,
    whileAway: true,
    repeats: true,
    isAvailable: () => useTabsStore.getState().tabs.length > 1,
    run: () => void stepTab(step),
  };
}

/**
 * @description
 * The commands that go to the next tab and to the one before
 */
export const STEP_PROJECT_COMMANDS: ReadonlyArray<ICommand> = [
  createStep(ECommand.NEXT_PROJECT, t("commands.stepProject.nextProject"), t("commands.nextTabSwitchProject"), "alt+shift+arrowright", 1),
  createStep(ECommand.PREVIOUS_PROJECT, t("commands.stepProject.previousProject"), t("commands.previousTabSwitchProject"), "alt+shift+arrowleft", -1),
];
