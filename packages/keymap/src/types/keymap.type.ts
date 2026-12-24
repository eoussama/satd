import type { TNullable } from "@eoussama/core";

import type { IShortcut } from "./shortcut.type.ts";



/**
 * @description
 * What the app gives a command to start with: the shortcuts that run it, and where they do.
 * A command is known by its id alone, which means nothing here.
 */
export interface ICommandDefault {

  /**
   * @description
   * The id of the command, such as "edit.undo", which no other command of the app has
   */
  readonly command: string;

  /**
   * @description
   * The shortcuts that run the command until the user changes them, the one to show for it first
   */
  readonly shortcuts: ReadonlyArray<IShortcut>;

  /**
   * @description
   * The context the shortcuts run the command in, such as "canvas".
   * Without one they run it in every context that has no command of its own for them.
   */
  readonly context?: string;
}

/**
 * @description
 * A binding: one shortcut that runs one command
 */
export interface IBinding {

  /**
   * @description
   * The id of the command the shortcut runs
   */
  readonly command: string;

  /**
   * @description
   * The shortcut that runs the command
   */
  readonly shortcut: IShortcut;

  /**
   * @description
   * The context the shortcut runs the command in,
   * or null when it does in every context that has no command of its own for it
   */
  readonly context: TNullable<string>;
}

/**
 * @description
 * A keymap: every binding in force, which is the app's defaults with the user's overrides in their place.
 * The bindings are in the order of the defaults, and those of one command in the order of its shortcuts.
 */
export type TKeymap = ReadonlyArray<IBinding>;
