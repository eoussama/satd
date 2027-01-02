import type { TNullable } from "@eoussama/core";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";



/**
 * @description
 * Check if the start page shows: the tab that is on has a new project nobody did anything with, and asks how to begin it
 *
 * @param id - The id of the project, for whether its tab shows that once it is on, which is the one that is on unless given
 * @returns True if it does, false while a project shows
 */
export function isAtStart(id: string = useProjectStore.getState().id): boolean {
  return useTabsStore.getState().tabs.some(tab => tab.id === id && tab.isStart === true);
}

/**
 * @description
 * Tell why something of a project cannot be done while the start page shows
 *
 * @returns The reason, or null once a project is begun
 */
export function explainStart(): TNullable<string> {
  return isAtStart() ? t("start.beginAProjectFirst") : null;
}

/**
 * @description
 * Check if a command waits for a project to be begun, as all do while the start page shows that are of nothing else
 *
 * @param command - The command
 * @returns True if it does, false where it has all it needs
 */
export function waitsForProject(command: ICommand): boolean {
  return isAtStart() && command.whileStart !== true && command.whileAway !== true;
}
