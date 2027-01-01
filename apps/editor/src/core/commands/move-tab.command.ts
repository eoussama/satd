import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useProjectStore } from "../../state/project.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { readPlace } from "../tabs/going.helper.ts";
import { moveTab, readZone } from "../tabs/pin.helper.ts";



/**
 * @description
 * Make a command that puts the tab that is on one place further, as a drag of it does: a pinned one among the pinned, any other among those behind them
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param step - Which way it goes
 * @returns The command
 */
function createMove(id: TCommand, title: string, step: 1 | -1): ICommand {
  return {
    id,
    title,
    words: t("commands.reorderTabsOrderOfTheProjects"),
    group: ECommandGroup.VIEW,
    shortcuts: [],
    whileTyping: false,
    whileAway: true,
    repeats: true,
    isAvailable: () => {
      const [first, last] = readZone(useProjectStore.getState().id);
      const place = readPlace() + step;

      return place >= first && place <= last;
    },
    run: () => moveTab(useProjectStore.getState().id, readPlace() + step),
  };
}

/**
 * @description
 * The commands that put the tab that is on elsewhere in the strip without a pointer
 */
export const MOVE_TAB_COMMANDS: ReadonlyArray<ICommand> = [
  createMove(ECommand.MOVE_TAB_LEFT, t("commands.moveTabLeft"), -1),
  createMove(ECommand.MOVE_TAB_RIGHT, t("commands.moveTabRight"), 1),
];
