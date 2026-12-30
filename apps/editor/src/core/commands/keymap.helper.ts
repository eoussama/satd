import type { TNullable } from "@eoussama/core";
import type { ICommandDefault, TKeymap, TPlatform } from "@satd/keymap";

import type { ICommand } from "../types/command.type.ts";

import { invariant } from "@eoussama/core";
import { ENamedKey, EPlatform, findShortcuts, formatShortcut, parseShortcut } from "@satd/keymap";



/**
 * @description
 * Read the shortcuts the commands start with, for the keymap to be built from.
 * A shortcut that cannot be read is a mistake in the registry, not something to carry on from, so it throws.
 *
 * @param commands - The commands of the editor
 * @returns Each command with its default shortcuts, in the order given
 */
export function toCommandDefaults(commands: ReadonlyArray<ICommand>): ReadonlyArray<ICommandDefault> {
  return commands.map(command => ({
    command: command.id,
    ...command.context !== undefined && { context: command.context },
    shortcuts: command.shortcuts.map((text) => {
      const [error, shortcut] = parseShortcut(text);

      invariant(error === null, () => `The command ${command.id} has a shortcut that cannot be read, "${text}": ${error?.message}`);

      return shortcut;
    }),
  }));
}

/**
 * @description
 * Write the shortcut to show for a command, the way the platform writes one: the first of those that run it.
 * A MacBook has one key that deletes, which is Backspace to a browser, so what the other one runs is shown there only when nothing else runs it.
 *
 * @param keymap - The keymap in force
 * @param command - The id of the command
 * @param platform - The kind of platform the shortcut is shown on
 * @returns The shortcut as people read it there, or null if nothing runs the command
 */
export function formatCommandShortcut(keymap: TKeymap, command: string, platform: TPlatform): TNullable<string> {
  const shortcuts = findShortcuts(keymap, command);
  const [shortcut] = platform === EPlatform.APPLE ? shortcuts.toSorted((first, second) => Number(first.key === ENamedKey.DELETE) - Number(second.key === ENamedKey.DELETE)) : shortcuts;

  return shortcut === undefined ? null : formatShortcut(shortcut, platform);
}
