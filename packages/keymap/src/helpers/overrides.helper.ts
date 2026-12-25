import type { TNonEmptyArray, TNullable, TResult } from "@eoussama/core";

import type { ICommandDefault, IOverridesProblem, IShortcut, TOverrides } from "../types/index.ts";

import { isObject, tryCatchSync } from "@eoussama/core";

import { OVERRIDES_VERSION } from "../consts/index.ts";
import { OverridesError } from "../errors/index.ts";
import { isSameShortcut, parseShortcut, serializeShortcut } from "./shortcut.helper.ts";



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
 * Take out of a list every shortcut that is in it already.
 * The list is gone through once, however long it is: a saved list is not trusted to be short.
 * Two shortcuts are the same when isSameShortcut says so, which looks at the key and the three modifiers.
 *
 * @param shortcuts - The list, which may have a shortcut more than once
 * @returns The list with each of its shortcuts once, where it first was
 */
function dropRepeats(shortcuts: ReadonlyArray<IShortcut>): ReadonlyArray<IShortcut> {
  const met = new Set<string>();

  return shortcuts.filter(({ alt, key, mod, shift }) => {
    const held = JSON.stringify([key, mod, alt, shift]);
    const isRepeat = met.has(held);

    met.add(held);

    return !isRepeat;
  });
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
 * Note that a value is not what the format expects, and carry on with a stand-in for it.
 * The stand-in only keeps the reading going: shortcuts with a problem are never returned.
 *
 * @param problems - The problems found so far, which the new one is added to
 * @param path - Where the value is in the text
 * @param message - What is wrong with the value
 * @param fallback - What stands in for the value
 * @returns The stand-in
 */
function reject<T>(problems: Array<IOverridesProblem>, path: string, message: string, fallback: T): T {
  problems.push({ path, message });

  return fallback;
}

/**
 * @description
 * Read one shortcut of a command, from the text a shortcut is written as
 *
 * @param value - The value to read
 * @param path - Where the value is in the text
 * @param problems - The problems found so far
 * @returns The shortcut alone in a list, or an empty list if the value is not the text of one
 */
function readShortcut(value: unknown, path: string, problems: Array<IOverridesProblem>): ReadonlyArray<IShortcut> {
  if (typeof value !== "string") {
    return reject(problems, path, "expected a string", []);
  }

  const [error, shortcut] = parseShortcut(value);

  return error === null ? [shortcut] : reject(problems, path, error.message, []);
}

/**
 * @description
 * Read the shortcuts the user left one command with.
 * A shortcut that is written twice is read once, where it first was: the others keep the order they are written in.
 *
 * @param value - The value to read
 * @param path - Where the value is in the text
 * @param problems - The problems found so far
 * @returns The shortcuts, each once, without whatever among them is not one
 */
function readShortcuts(value: unknown, path: string, problems: Array<IOverridesProblem>): ReadonlyArray<IShortcut> {
  return Array.isArray(value)
    ? dropRepeats(value.flatMap((shortcut: unknown, index) => readShortcut(shortcut, `${path}[${index}]`, problems)))
    : reject(problems, path, "expected a list", []);
}

/**
 * @description
 * Read the user's own shortcuts.
 * Shortcuts saved in another version of the format are not read any further, since their fields may mean something else.
 *
 * @param value - The value to read
 * @param problems - The problems found so far
 * @returns The shortcuts, or a stand-in for whatever in them is not what the format expects
 */
function readOverrides(value: unknown, problems: Array<IOverridesProblem>): TOverrides {
  if (!isObject(value)) {
    return reject(problems, "", "expected an object", {});
  }

  if (value.version !== OVERRIDES_VERSION) {
    return reject(problems, "version", `expected ${OVERRIDES_VERSION}`, {});
  }

  if (!isObject(value.overrides)) {
    return reject(problems, "overrides", "expected an object", {});
  }

  return Object.fromEntries(Object.entries(value.overrides).map(([command, shortcuts]) => {
    return [command, readShortcuts(shortcuts, `overrides[${JSON.stringify(command)}]`, problems)];
  }));
}

/**
 * @description
 * Check if a list has anything in it
 *
 * @param items - The list to check
 * @returns True if the list has at least one item, false otherwise
 */
function isNonEmpty<T>(items: Array<T>): items is TNonEmptyArray<T> {
  return items.length > 0;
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

/**
 * @description
 * Find the commands the user has shortcuts for that the app does not have.
 * They are what another build saved, most likely a newer one, and they are kept for it:
 * nothing here drops them, and they bind nothing in the meantime.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts
 * @returns The ids of the commands, in the order the overrides have them
 */
export function findUnknownCommands(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides): ReadonlyArray<string> {
  return Object.keys(overrides).filter(command => !defaults.some(item => item.command === command));
}

/**
 * @description
 * Write the user's own shortcuts as the JSON text they are saved as, indented by two spaces.
 * Each shortcut is written as its text, such as "mod+shift+z".
 *
 * @param overrides - The user's own shortcuts
 * @returns The JSON text of the shortcuts
 */
export function serializeOverrides(overrides: TOverrides): string {
  const written = Object.entries(overrides).map(([command, shortcuts]) => [command, shortcuts.map(serializeShortcut)]);

  return JSON.stringify({ version: OVERRIDES_VERSION, overrides: Object.fromEntries(written) }, null, 2);
}

/**
 * @description
 * Read the user's own shortcuts from the JSON text they are saved as.
 * The text is not trusted: it has to be JSON in the version of the format this build writes,
 * with a list under each command, and in each list nothing but texts that parseShortcut reads.
 * Whatever else the text holds is left out.
 * A shortcut written twice under one command is read once, however each copy is spelled: a command runs the same
 * with one of it as with two, and nothing here that changes a list keeps both. The first one stays where it is and
 * the copies after it are dropped, so the shortcuts of a command keep the order they were written in, and so do the commands.
 * The same shortcut under two commands is kept under both: findConflicts tells of that.
 * The shortcuts of a command the app does not have are kept, so that a build does not lose what a newer one saved:
 * findUnknownCommands tells which they are.
 *
 * @param text - The JSON text to read
 * @returns The user's own shortcuts, or an error that lists everything wrong with the text and where
 */
export function parseOverrides(text: string): TResult<OverridesError, TOverrides> {
  const [error, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  if (error !== null) {
    return [new OverridesError([{ path: "", message: "expected JSON" }]), null];
  }

  const problems: Array<IOverridesProblem> = [];
  const overrides = readOverrides(value, problems);

  return isNonEmpty(problems) ? [new OverridesError(problems), null] : [null, overrides];
}
