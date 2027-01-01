import type { TNullable } from "@eoussama/core";
import type { ICommandDefault, TKeymap, TPlatform } from "@satd/keymap";

import type { TShortcutContext } from "../enums/shortcut-context.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { invariant } from "@eoussama/core";
import { ENamedKey, EPlatform, formatShortcut, parseShortcut, resolveCommand } from "@satd/keymap";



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
 * One that runs another command, as it does once the user gave it to that, is not shown for this one.
 * A MacBook has one key that deletes, which is Backspace to a browser, so what the other one runs is shown there only when nothing else runs it.
 *
 * @param keymap - The keymap in force
 * @param command - The id of the command
 * @param platform - The kind of platform the shortcut is shown on
 * @param contexts - What holds now of what a shortcut can go by, for one that runs another command while that holds not to be shown. Nothing does unless given.
 * @returns The shortcut as people read it there, or null if nothing runs the command
 */
export function formatCommandShortcut(keymap: TKeymap, command: string, platform: TPlatform, contexts: ReadonlyArray<TShortcutContext> = []): TNullable<string> {
  const isTaken = ({ context, shortcut }: TKeymap[number]): boolean => context === null && contexts.some(holding => resolveCommand(keymap, shortcut, holding) !== command);
  const shortcuts = keymap
    .filter(binding => binding.command === command && resolveCommand(keymap, binding.shortcut, binding.context) === command && !isTaken(binding))
    .map(binding => binding.shortcut);
  const [shortcut] = platform === EPlatform.APPLE ? shortcuts.toSorted((first, second) => Number(first.key === ENamedKey.DELETE) - Number(second.key === ENamedKey.DELETE)) : shortcuts;

  return shortcut === undefined ? null : formatShortcut(shortcut, platform);
}
