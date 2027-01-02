import type { ICommand } from "../types/command.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";



/**
 * @description
 * Check if the start page shows: the tab that is on has a new project nobody did anything with, and asks how to begin it
 *
 * @returns True if it does, false while a project shows
 */
export function isAtStart(): boolean {
  const { id } = useProjectStore.getState();

  return useTabsStore.getState().tabs.some(tab => tab.id === id && tab.isStart === true);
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
