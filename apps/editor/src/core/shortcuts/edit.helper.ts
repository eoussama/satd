import type { ICommandDefault, IShortcut, TOverrides } from "@satd/keymap";

import { createKeymap, isSameShortcut, unbindShortcut } from "@satd/keymap";



/**
 * @description
 * Take a shortcut over for a command: remove it from every other command that has it, so that it runs this one alone.
 * This is how a conflict the keymap package finds is settled. The command itself keeps its shortcuts as they are.
 *
 * @param defaults - The commands of the editor, each with the shortcuts it starts with
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command that keeps the shortcut
 * @param shortcut - The shortcut to take over
 * @returns The user's own shortcuts without the shortcut on any other command, or as they were given if no other had it
 */
export function takeOverShortcut(defaults: ReadonlyArray<ICommandDefault>, overrides: TOverrides, command: string, shortcut: IShortcut): TOverrides {
  return createKeymap(defaults, overrides)
    .filter(binding => binding.command !== command && isSameShortcut(binding.shortcut, shortcut))
    .reduce((next, binding) => unbindShortcut(defaults, next, binding.command, shortcut), overrides);
}
