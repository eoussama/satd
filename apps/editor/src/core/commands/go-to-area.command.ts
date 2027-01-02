import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { goToArea } from "../focus/area.helper.ts";



/**
 * @description
 * Make a command that gives the focus to another part of the editor, from wherever it is, a field and a dialog included
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param step - Which way it goes
 * @returns The command
 */
function createGoToArea(id: TCommand, title: string, shortcut: string, step: 1 | -1): ICommand {
  return {
    id,
    title,
    group: ECommandGroup.VIEW,
    shortcuts: [shortcut],
    whileTyping: true,
    whileStart: true,
    repeats: false,
    isAvailable: () => true,
    run: () => goToArea(step),
  };
}

/**
 * @description
 * The commands that take the keyboard from one part of the editor to another in one press, where the Tab key would stop at everything between them
 */
export const GO_TO_AREA_COMMANDS: ReadonlyArray<ICommand> = [
  createGoToArea(ECommand.NEXT_AREA, t("commands.goToTheNextPartOfThe"), "f6", 1),
  createGoToArea(ECommand.PREVIOUS_AREA, t("commands.goToThePreviousPartOfThe"), "shift+f6", -1),
];
