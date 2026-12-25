import type { TNullable } from "@eoussama/core";
import type { IShortcut } from "@satd/keymap";

import type { TCommandGroup } from "../enums/command-group.enum.ts";
import type { TCommand } from "../enums/command.enum.ts";
import type { TRecording } from "../enums/recording.enum.ts";



/**
 * @description
 * A shortcut that more than one command has, as the command it is listed under sees it
 */
export interface IShortcutConflict {

  /**
   * @description
   * What the other commands that have the shortcut are called, in the order of the keymap
   */
  readonly rivals: ReadonlyArray<string>;

  /**
   * @description
   * What the one command the shortcut runs is called, which is the first that has it
   */
  readonly runner: string;
}

/**
 * @description
 * One shortcut of a command, as the settings list it
 */
export interface IShortcutKey {

  /**
   * @description
   * The shortcut as it is saved, such as "mod+z", which tells it from the other shortcuts of its command
   */
  readonly id: string;

  /**
   * @description
   * The shortcut
   */
  readonly shortcut: IShortcut;

  /**
   * @description
   * The shortcut as people read it on the platform, such as "Ctrl+Z"
   */
  readonly label: string;

  /**
   * @description
   * The other commands that have the shortcut and the one it runs, or null when no other command has it
   */
  readonly conflict: TNullable<IShortcutConflict>;

  /**
   * @description
   * What the browser or the system does with the shortcut when it keeps it for itself, or null when a page can count on it
   */
  readonly reserved: TNullable<string>;
}

/**
 * @description
 * A command with its shortcuts, as the settings list it
 */
export interface IShortcutRow {

  /**
   * @description
   * The id of the command
   */
  readonly command: TCommand;

  /**
   * @description
   * What the command is called
   */
  readonly title: string;

  /**
   * @description
   * The shortcuts that run the command, the one shown for it first
   */
  readonly keys: ReadonlyArray<IShortcutKey>;

  /**
   * @description
   * Whether the user changed the shortcuts of the command, which can then be given back its defaults
   */
  readonly changed: boolean;
}

/**
 * @description
 * A group of commands with their shortcuts, as the settings list it
 */
export interface IShortcutGroup {

  /**
   * @description
   * The group
   */
  readonly group: TCommandGroup;

  /**
   * @description
   * What the group is called
   */
  readonly title: string;

  /**
   * @description
   * The commands of the group, in the order of the registry
   */
  readonly rows: ReadonlyArray<IShortcutRow>;
}

/**
 * @description
 * What the list of shortcuts is searched for
 */
export interface IShortcutQuery {

  /**
   * @description
   * What the command is called, or part of it. Nothing typed finds every command.
   */
  readonly text: string;

  /**
   * @description
   * A shortcut the command has, or null when commands are not searched by shortcut
   */
  readonly shortcut: TNullable<IShortcut>;
}

/**
 * @description
 * What a key pressed while a shortcut is recorded comes to
 */
export interface IRecordingStep {

  /**
   * @description
   * What the press does to the recording
   */
  readonly step: TRecording;

  /**
   * @description
   * The shortcut the press makes when it is taken, or null otherwise
   */
  readonly shortcut: TNullable<IShortcut>;
}
