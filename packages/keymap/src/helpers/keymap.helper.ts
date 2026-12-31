import type { TNullable } from "@eoussama/core";

import type { IBinding, ICommandDefault, IConflict, IShortcut, TKeymap, TOverrides } from "../types/index.ts";

import { findOverride } from "./overrides.helper.ts";
import { isSameShortcut } from "./shortcut.helper.ts";



/**
 * @description
 * Build the keymap: for each command the app has, the shortcuts the user left it with, or its defaults if they left it alone.
 * The overrides of a command the app does not have bind nothing.
 * The commands the user changed come first, so that a shortcut the user gave to one runs it where another has it by default,
 * as a command does that a later version of the app brought.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts, none unless given
 * @returns The keymap
 */
export function createKeymap(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides = {}): TKeymap {
  const isChanged = ({ command }: ICommandDefault): boolean => findOverride(overrides, command) !== null;

  return [...defaults.filter(isChanged), ...defaults.filter(item => !isChanged(item))].flatMap(({ command, shortcuts, context = null }) => {
    return (findOverride(overrides, command) ?? shortcuts).map(shortcut => ({ command, shortcut, context }));
  });
}

/**
 * @description
 * Find the shortcuts that run a command, the one to show for it first
 *
 * @param keymap - The keymap to look in
 * @param command - The id of the command
 * @returns The shortcuts, none if nothing runs the command
 */
export function findShortcuts(keymap: TKeymap, command: string): ReadonlyArray<IShortcut> {
  return keymap.filter(binding => binding.command === command).map(binding => binding.shortcut);
}

/**
 * @description
 * Find the command a shortcut runs where it is pressed.
 * A command of the context the key is pressed in comes before one that runs everywhere,
 * so one shortcut can run one command on the canvas and another in a text field.
 * Where two commands could still run, the first in the keymap does.
 *
 * @param keymap - The keymap to look in
 * @param shortcut - The shortcut pressed
 * @param context - The context it is pressed in, none unless given
 * @returns The id of the command, or null if the shortcut runs nothing there
 */
export function resolveCommand(keymap: TKeymap, shortcut: IShortcut, context: TNullable<string> = null): TNullable<string> {
  const bound = keymap.filter(binding => isSameShortcut(binding.shortcut, shortcut));
  const binding = bound.find(candidate => candidate.context === context) ?? bound.find(candidate => candidate.context === null);

  return binding?.command ?? null;
}

/**
 * @description
 * Find the shortcuts that more than one command has in one context, each of which can only run the first of them.
 * A shortcut that one command has in a context and another has without one is no conflict:
 * the command of the context is the one meant to run there.
 *
 * @param keymap - The keymap to look in
 * @returns The conflicts, in the order the keymap comes to their shortcuts
 */
export function findConflicts(keymap: TKeymap): ReadonlyArray<IConflict> {
  return keymap.flatMap((binding, index) => {
    const shares = (other: IBinding): boolean => other.context === binding.context && isSameShortcut(other.shortcut, binding.shortcut);
    const commands = [...new Set(keymap.filter(shares).map(other => other.command))];

    return keymap.findIndex(shares) === index && commands.length > 1
      ? [{ shortcut: binding.shortcut, context: binding.context, commands }]
      : [];
  });
}
