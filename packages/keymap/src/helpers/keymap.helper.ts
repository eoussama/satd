import type { ICommandDefault, IShortcut, TKeymap, TOverrides } from "../types/index.ts";

import { findOverride } from "./overrides.helper.ts";



/**
 * @description
 * Build the keymap: for each command the app has, the shortcuts the user left it with, or its defaults if they left it alone.
 * The overrides of a command the app does not have bind nothing.
 *
 * @param defaults - The commands of the app, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts, none unless given
 * @returns The keymap
 */
export function createKeymap(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides = {}): TKeymap {
  return defaults.flatMap(({ command, shortcuts, context = null }) => {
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
