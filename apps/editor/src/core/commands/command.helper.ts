import type { TNullable } from "@eoussama/core";

import type { ICommand } from "../types/command.type.ts";

import { COMMANDS } from "../consts/commands.const.ts";
import { isAtStart } from "../start/shown.helper.ts";



/**
 * @description
 * Find a command of the editor by its id
 *
 * @param id - The id of the command
 * @returns The command, or null if the editor has none under that id
 */
export function findCommand(id: string): TNullable<ICommand> {
  return COMMANDS.find(command => command.id === id) ?? null;
}

/**
 * @description
 * Check if a shortcut is one the browser does the same with by itself as a command of the editor does, such as its paste
 *
 * @param shortcut - The shortcut, as it is written
 * @returns True if the browser would do what a command does, whatever shortcut the command has now, false otherwise
 */
export function isNativeShortcut(shortcut: string): boolean {
  return COMMANDS.some(command => command.native === shortcut);
}

/**
 * @description
 * Check if a command can run now: it would do something, and is none that waits for a project to be begun while the start page shows
 *
 * @param command - The command
 * @returns True if it can, false otherwise
 */
export function canRun(command: ICommand): boolean {
  return (command.whileStart === true || command.whileAway === true || !isAtStart()) && command.isAvailable();
}

/**
 * @description
 * Run a command of the editor, if it can run now.
 * This is what a button, a menu item and a shortcut all do, so none of them runs what the others would not.
 *
 * @param id - The id of the command
 * @returns True if the command ran, false if the editor has no such command or it is not available now
 */
export function runCommand(id: string): boolean {
  const command = findCommand(id);

  if (command === null || !canRun(command)) {
    return false;
  }

  command.run();

  return true;
}
