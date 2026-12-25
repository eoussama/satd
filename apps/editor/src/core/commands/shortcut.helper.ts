import type { TNullable } from "@eoussama/core";
import type { TKeymap, TPlatform } from "@satd/keymap";

import type { ICommand } from "../types/command.type.ts";

import { readShortcut, resolveCommand } from "@satd/keymap";
import { findCommand } from "./command.helper.ts";



/**
 * @description
 * What takes keys for itself: a field being typed in, and a menu, a list or a dialog being browsed.
 * A list of the editor's own, such as the layers, is not one: it says that the shortcuts are welcome in it,
 * since what is selected in it is what the commands act on.
 */
const KEY_TAKERS = [
  "input",
  "textarea",
  "select",
  "[contenteditable='']",
  "[contenteditable='true']",
  "[role='menu']",
  "[role='listbox']:not([data-shortcuts])",
  "[role='dialog']",
].join(", ");

/**
 * @description
 * Check if what a key is pressed on takes keys for itself, so that a letter typed there is a letter and not a shortcut.
 * It does when it is a field being typed in or is inside one, or is inside a menu, a list or a dialog,
 * unless the list is one that welcomes the shortcuts.
 *
 * @param target - What the key is pressed on, which is what has the focus
 * @returns True if the keys are its own, false otherwise
 */
export function takesKeys(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(KEY_TAKERS) !== null;
}

/**
 * @description
 * Run the command a key press stands for, if it stands for one that may run where the key is pressed.
 *
 * - A press something else has already handled, and one that only composes a character, run nothing.
 * - A press on what takes keys for itself runs only a command whose shortcuts run while typing.
 *   Any other is left to what it is pressed on, so mod+z in a field undoes the typing.
 * - A press that stands for a command is kept from the browser, whether the command then runs or not,
 *   so mod+d never opens the browser's bookmarks.
 * - A key that is held runs only a command that repeats, and a command that is not available does not run.
 *
 * @param event - The key press, as the browser tells of it
 * @param keymap - The keymap in force
 * @param platform - The kind of platform the key is pressed on
 * @returns The command that ran, or null if the press ran none
 */
export function runKeyPress(event: KeyboardEvent, keymap: TKeymap, platform: TPlatform): TNullable<ICommand> {
  if (event.defaultPrevented || event.isComposing) {
    return null;
  }

  const shortcut = readShortcut(event, platform);
  const command = shortcut === null ? null : findCommand(resolveCommand(keymap, shortcut) ?? "");

  if (command === null || (takesKeys(event.target) && !command.whileTyping)) {
    return null;
  }

  event.preventDefault();

  if ((event.repeat && !command.repeats) || !command.isAvailable()) {
    return null;
  }

  command.run();

  return command;
}
