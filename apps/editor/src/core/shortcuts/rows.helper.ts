import type { IShortcut, TKeymap, TOverrides, TPlatform } from "@satd/keymap";

import type { ICommand } from "../types/command.type.ts";
import type { IShortcutGroup, IShortcutKey, IShortcutQuery, IShortcutRow } from "../types/shortcut.type.ts";

import { findConflicts, findOverride, findReserved, findShortcuts, formatShortcut, isSameShortcut, serializeShortcut } from "@satd/keymap";
import { COMMAND_GROUP_TITLES } from "../consts/command-group.const.ts";



/**
 * @description
 * List the commands with their shortcuts, the way the settings show them: group after group in the order of the registry,
 * each command with the shortcuts in force for it, written for the platform.
 * A shortcut more than one command has says which the others are and which of them it runs, as the keymap package finds it.
 * One the browser or the system keeps for itself on the platform says what is done with it.
 *
 * @param commands - The commands of the editor, in the order they are listed in
 * @param keymap - The keymap in force
 * @param overrides - The user's own shortcuts, which tell the commands they changed
 * @param platform - The kind of platform the shortcuts are shown on
 * @returns The groups, each with its commands
 */
export function toShortcutGroups(commands: ReadonlyArray<ICommand>, keymap: TKeymap, overrides: TOverrides, platform: TPlatform): ReadonlyArray<IShortcutGroup> {
  const conflicts = findConflicts(keymap);
  const titles = new Map<string, string>(commands.map(command => [command.id, command.title]));

  /**
   * @description
   * Describe one shortcut of a command
   *
   * @param command - The command the shortcut is listed under
   * @param shortcut - The shortcut
   * @returns The shortcut as the settings list it
   */
  const toKey = (command: ICommand, shortcut: IShortcut): IShortcutKey => {
    const shared = conflicts.find(conflict => conflict.commands.includes(command.id) && isSameShortcut(conflict.shortcut, shortcut));
    const [runner = command.id] = shared?.commands ?? [];

    return {
      id: serializeShortcut(shortcut),
      shortcut,
      label: formatShortcut(shortcut, platform),
      conflict: shared === undefined
        ? null
        : {
            rivals: shared.commands.filter(id => id !== command.id).map(id => titles.get(id) ?? id),
            runner: titles.get(runner) ?? runner,
          },
      reserved: findReserved(shortcut, platform)?.reason ?? null,
    };
  };

  const rows = commands.map(command => ({
    group: command.group,
    row: {
      command: command.id,
      title: command.title,
      keys: findShortcuts(keymap, command.id).map(shortcut => toKey(command, shortcut)),
      changed: findOverride(overrides, command.id) !== null,
    },
  }));

  return [...new Set(commands.map(command => command.group))].map(group => ({
    group,
    title: COMMAND_GROUP_TITLES[group],
    rows: rows.filter(item => item.group === group).map(item => item.row),
  }));
}

/**
 * @description
 * Leave a command out of the listed commands, as one is that the editor does not have here.
 * A group left with no command is left out. The shortcuts of the commands that stay say what they said:
 * one that the command left out has too still names it.
 *
 * @param groups - The groups, each with its commands
 * @param command - The id of the command to leave out
 * @returns The groups without the command
 */
export function omitShortcutRow(groups: ReadonlyArray<IShortcutGroup>, command: string): ReadonlyArray<IShortcutGroup> {
  return groups
    .map(group => ({ ...group, rows: group.rows.filter(row => row.command !== command) }))
    .filter(group => group.rows.length > 0);
}

/**
 * @description
 * Check if a command is one a search looks for.
 * By name, every word typed has to be in what the command or its group is called, whatever the case.
 * By shortcut, the command has to have the shortcut. A search for both looks for both.
 *
 * @param row - The command as the settings list it
 * @param group - What its group is called
 * @param query - What is searched for
 * @returns True if the command is found, false otherwise
 */
function matches(row: IShortcutRow, group: string, query: IShortcutQuery): boolean {
  const name = `${group} ${row.title}`.toLowerCase();
  const words = query.text.toLowerCase().split(/\s+/).filter(word => word !== "");
  const { shortcut } = query;

  return words.every(word => name.includes(word))
    && (shortcut === null || row.keys.some(key => isSameShortcut(key.shortcut, shortcut)));
}

/**
 * @description
 * Keep of the listed commands the ones a search finds. A group left with no command is left out.
 * A search for nothing keeps every command, and gives back the groups it was given.
 *
 * @param groups - The groups, each with its commands
 * @param query - What is searched for
 * @returns The groups that have a command the search finds, each with those commands
 */
export function filterShortcutGroups(groups: ReadonlyArray<IShortcutGroup>, query: IShortcutQuery): ReadonlyArray<IShortcutGroup> {
  if (query.text.trim() === "" && query.shortcut === null) {
    return groups;
  }

  return groups
    .map(group => ({ ...group, rows: group.rows.filter(row => matches(row, group.title, query)) }))
    .filter(group => group.rows.length > 0);
}

/**
 * @description
 * Check if two shortcuts are listed the same way: the same shortcut, written the same, with the same warnings
 *
 * @param first - A shortcut as the settings list it
 * @param second - Another, or nothing where a command has fewer shortcuts
 * @returns True if nothing of what they show differs, false otherwise
 */
function isSameKey(first: IShortcutKey, second: IShortcutKey | undefined): boolean {
  return second !== undefined
    && first.id === second.id
    && first.label === second.label
    && first.reserved === second.reserved
    && first.conflict?.runner === second.conflict?.runner
    && first.conflict?.rivals.join("\n") === second.conflict?.rivals.join("\n");
}

/**
 * @description
 * Check if a command is listed the same way twice: under the same name, with the same shortcuts in the same order,
 * each with the same warnings. The list is made anew whenever a shortcut changes, so a command the change left alone
 * is told by what it shows, and need not be shown again.
 *
 * @param first - A command as the settings list it
 * @param second - The command as they list it at another moment
 * @returns True if nothing of what they show differs, false otherwise
 */
export function isSameShortcutRow(first: IShortcutRow, second: IShortcutRow): boolean {
  return first === second || (
    first.command === second.command
    && first.title === second.title
    && first.changed === second.changed
    && first.keys.length === second.keys.length
    && first.keys.every((key, index) => isSameKey(key, second.keys[index]))
  );
}
