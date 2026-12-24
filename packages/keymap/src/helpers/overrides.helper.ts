import type { TNullable } from "@eoussama/core";

import type { ICommandDefault, IShortcut, TOverrides } from "../types/index.ts";

import { isSameShortcut, serializeShortcut } from "./shortcut.helper.ts";



/**
 * @description
 * Check if two lists hold the same shortcuts in the same order
 *
 * @param first - A list of shortcuts
 * @param second - Another list of shortcuts
 * @returns True if the lists are the same, false otherwise
 */
function isSameList(first: ReadonlyArray<IShortcut>, second: ReadonlyArray<IShortcut>): boolean {
  return first.map(serializeShortcut).join(" ") === second.map(serializeShortcut).join(" ");
}

/**
 * @description
 * Take out of a list every shortcut that is in it already
 *
 * @param shortcuts - The list, which may have a shortcut more than once
 * @returns The list with each of its shortcuts once, where it first was
 */
function dropRepeats(shortcuts: ReadonlyArray<IShortcut>): ReadonlyArray<IShortcut> {
  return shortcuts.filter((shortcut, index) => shortcuts.findIndex(other => isSameShortcut(other, shortcut)) === index);
}

/**
 * @description
 * Change the shortcuts a command has: those the user left it with, or its defaults if they left it alone.
 * A change that changes nothing gives back the overrides it was given.
 * A command that ends up with its defaults, in their order, is a command left alone: nothing is kept for it.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command
 * @param change - What to make of the shortcuts the command has
 * @returns The user's own shortcuts, with those of the command changed
 */
function changeShortcuts(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides, command: string, change: (shortcuts: ReadonlyArray<IShortcut>) => ReadonlyArray<IShortcut>): TOverrides {
  const own = defaults.find(item => item.command === command)?.shortcuts;
  const before = findOverride(overrides, command) ?? own ?? [];
  const after = dropRepeats(change(before));

  if (isSameList(after, before)) {
    return overrides;
  }

  return own !== undefined && isSameList(after, own) ? resetCommand(overrides, command) : { ...overrides, [command]: after };
}

/**
 * @description
 * Find the shortcuts the user left a command with.
 * Only what the overrides hold themselves is looked at, so a command called "constructor" finds nothing of what every object has.
 *
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command
 * @returns The shortcuts, or null if the user left the command as the app has it
 */
export function findOverride(overrides: TOverrides, command: string): TNullable<ReadonlyArray<IShortcut>> {
  return Object.entries(overrides).find(([key]) => key === command)?.[1] ?? null;
}

/**
 * @description
 * Add a shortcut to those that run a command, after the ones it has.
 * A shortcut the command has already is not added again.
 * Whether another command has it is not looked at: findConflicts tells.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command
 * @param shortcut - The shortcut to add
 * @returns The user's own shortcuts with the one added, or as they were given if the command had it already
 */
export function bindShortcut(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides, command: string, shortcut: IShortcut): TOverrides {
  return changeShortcuts(defaults, overrides, command, shortcuts => [...shortcuts, shortcut]);
}

/**
 * @description
 * Remove a shortcut from those that run a command.
 * A command whose last shortcut is removed is left with none, which is not the same as left alone.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command
 * @param shortcut - The shortcut to remove
 * @returns The user's own shortcuts without the one removed, or as they were given if the command did not have it
 */
export function unbindShortcut(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides, command: string, shortcut: IShortcut): TOverrides {
  return changeShortcuts(defaults, overrides, command, shortcuts => shortcuts.filter(other => !isSameShortcut(other, shortcut)));
}

/**
 * @description
 * Replace one of the shortcuts that run a command with another, which takes its place among them.
 * A shortcut the command has already is not there twice afterwards.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command
 * @param from - The shortcut to replace
 * @param to - The shortcut to put in its place
 * @returns The user's own shortcuts with the one replaced, or as they were given if the command did not have it
 */
export function rebindShortcut(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides, command: string, from: IShortcut, to: IShortcut): TOverrides {
  return changeShortcuts(defaults, overrides, command, shortcuts => shortcuts.map(other => isSameShortcut(other, from) ? to : other));
}

/**
 * @description
 * Give a command back its defaults, by forgetting what the user left it with
 *
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command
 * @returns The user's own shortcuts with nothing for the command, or as they were given if they had nothing for it
 */
export function resetCommand(overrides: TOverrides, command: string): TOverrides {
  return findOverride(overrides, command) === null
    ? overrides
    : Object.fromEntries(Object.entries(overrides).filter(([key]) => key !== command));
}
