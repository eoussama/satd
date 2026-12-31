import type { TNullable } from "@eoussama/core";

import type { IBinding, ICommandDefault, IConflict, IShortcut, TKeymap, TOverrides } from "../types/index.ts";

import { findOverride } from "./overrides.helper.ts";
import { isSameShortcut } from "./shortcut.helper.ts";



/**
 * @description
 * Build the keymap: for each command the app has, the shortcuts the user left it with, or its defaults if they left it alone.
 * The overrides of a command the app does not have bind nothing.
 * A shortcut the user gave a command is told from those it starts with, so that it runs that command where another has it by default,
 * as a command does that a later version of the app brought.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts, none unless given
 * @returns The keymap
 */
export function createKeymap(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides = {}): TKeymap {
  return defaults.flatMap(({ command, shortcuts, context = null }) => (findOverride(overrides, command) ?? shortcuts).map((shortcut): IBinding => {
    return { command, shortcut, context, ...shortcuts.some(own => isSameShortcut(own, shortcut)) ? null : { isGiven: true } };
  }));
}

/**
 * @description
 * Put the bindings of one shortcut in the order they count in: those the user gave first, and otherwise as they are in the keymap
 *
 * @param bindings - The bindings
 * @returns The bindings, the one that runs its command first
 */
function rank(bindings: ReadonlyArray<IBinding>): ReadonlyArray<IBinding> {
  return bindings.toSorted((first, second) => Number(second.isGiven === true) - Number(first.isGiven === true));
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
 * Where two commands could still run, the one does that the user gave the shortcut to, and otherwise the first in the keymap.
 *
 * @param keymap - The keymap to look in
 * @param shortcut - The shortcut pressed
 * @param context - The context it is pressed in, none unless given
 * @returns The id of the command, or null if the shortcut runs nothing there
 */
export function resolveCommand(keymap: TKeymap, shortcut: IShortcut, context: TNullable<string> = null): TNullable<string> {
  const bound = rank(keymap.filter(binding => isSameShortcut(binding.shortcut, shortcut)));
  const binding = bound.find(candidate => candidate.context === context) ?? bound.find(candidate => candidate.context === null);

  return binding?.command ?? null;
}

/**
 * @description
 * Find the shortcuts that more than one command has in one context, each of which can only run one of them, which is told first.
 * A shortcut that one command has in a context and another has without one is no conflict:
 * the command of the context is the one meant to run there.
 *
 * @param keymap - The keymap to look in
 * @returns The conflicts, in the order the keymap comes to their shortcuts
 */
export function findConflicts(keymap: TKeymap): ReadonlyArray<IConflict> {
  return keymap.flatMap((binding, index) => {
    const shares = (other: IBinding): boolean => other.context === binding.context && isSameShortcut(other.shortcut, binding.shortcut);
    const commands = [...new Set(rank(keymap.filter(shares)).map(other => other.command))];

    return keymap.findIndex(shares) === index && commands.length > 1
      ? [{ shortcut: binding.shortcut, context: binding.context, commands }]
      : [];
  });
}
