import type { TNullable } from "@eoussama/core";

import type { TCommandGroup } from "../enums/command-group.enum.ts";
import type { TCommand } from "../enums/command.enum.ts";
import type { TShortcutContext } from "../enums/shortcut-context.enum.ts";



/**
 * @description
 * A command: one thing the editor can do, as plain data.
 * A button, a menu item and a shortcut that do the same thing all run the one command,
 * so they are available together, and show the same title and the same shortcut.
 */
export interface ICommand {

  /**
   * @description
   * What tells the command from every other, and what its shortcuts are kept under
   */
  readonly id: TCommand;

  /**
   * @description
   * What the command is called on a button, in a menu and in a tooltip
   */
  readonly title: string;

  /**
   * @description
   * Tell what the command is called now, where that goes by what it would act on, as a prefab that is open is no project.
   * It has its title in a list of what the commands are at any time, as that of the shortcuts is. Few commands have one.
   *
   * @returns What a button, a menu and the command menu call it
   */
  readonly toTitle?: () => string;

  /**
   * @description
   * What else people call what the command does, for the command menu to find it by, with a comma between one name and the next.
   * What its title says already is not said again. A command whose title says it all has none.
   */
  readonly words?: string;

  /**
   * @description
   * The group the command is listed in
   */
  readonly group: TCommandGroup;

  /**
   * @description
   * The shortcuts that run the command until the user changes them, written the way the keymap package reads them,
   * such as "mod+shift+z". The first is the one shown for the command. A command can have none.
   */
  readonly shortcuts: ReadonlyArray<string>;

  /**
   * @description
   * What has to hold for its shortcuts to run the command. While it does, they run it before any command that has them too and names nothing,
   * as Enter goes into a group that is selected and edits a TextDraw otherwise. Few commands have one.
   */
  readonly context?: TShortcutContext;

  /**
   * @description
   * The shortcut the browser does the same with by itself, and tells the page of in an event of its own, as it does of a paste.
   * That press is left to the browser, and what hears of the event does what the command does. Few commands have one.
   */
  readonly native?: string;

  /**
   * @description
   * Whether its shortcuts run the command while the user types in a field or browses a menu.
   * Most do not: there mod+z undoes the typing, and Backspace deletes a letter.
   */
  readonly whileTyping: boolean;

  /**
   * @description
   * Whether its shortcuts run the command while another window has the project that is on. Only what is not done to that project does,
   * such as going to another one. The rest rests until the project is gone on with here.
   */
  readonly whileAway?: boolean;

  /**
   * @description
   * Whether the command runs while the start page shows. Beside what is not done to the project that is on, which `whileAway` says,
   * only what begins one does, and what is of the editor as a whole.
   */
  readonly whileStart?: boolean;

  /**
   * @description
   * Whether holding one of its shortcuts down runs the command again and again, as holding mod+z keeps undoing
   */
  readonly repeats: boolean;

  /**
   * @description
   * Check if the command can run now. One that cannot is shown disabled, and its shortcuts do nothing.
   *
   * @returns True if running the command would do something, false otherwise
   */
  readonly isAvailable: () => boolean;

  /**
   * @description
   * Check if what the command toggles is on now. Only a command that toggles something has it.
   *
   * @returns True if it is on, false otherwise
   */
  readonly isActive?: () => boolean;

  /**
   * @description
   * Tell what the command would act on now, to say after its title, as in "Undo Move".
   * Only a command whose title alone does not say it has it.
   *
   * @returns What it would act on, or null when there is nothing to say
   */
  readonly detail?: () => TNullable<string>;

  /**
   * @description
   * Do what the command does. It is only called when the command is available.
   */
  readonly run: () => void;

  /**
   * @description
   * Take the keys to what the command opened. It is called after the command ran with its shortcut or from the command menu, and not after
   * a button or an item of a menu: whoever works with the pointer has the keys stay where they are. Only a command that opens something to type in has it.
   */
  readonly takeKeys?: () => void;
}

/**
 * @description
 * A command as a component shows it now: what to call it, whether it can run, and how to run it.
 * It is read again whenever a store changes, so a button is enabled the moment its command becomes available.
 */
export interface ICommandView {

  /**
   * @description
   * What the command is called
   */
  readonly title: string;

  /**
   * @description
   * What the command would act on now, to say after its title, or null when there is nothing to say
   */
  readonly detail: TNullable<string>;

  /**
   * @description
   * The shortcut to show for the command, written the way the user's platform writes one, or null if nothing runs it
   */
  readonly shortcut: TNullable<string>;

  /**
   * @description
   * Whether the command can run now
   */
  readonly available: boolean;

  /**
   * @description
   * Whether what the command toggles is on now, or null for a command that toggles nothing
   */
  readonly active: TNullable<boolean>;

  /**
   * @description
   * Run the command, if it is available
   */
  readonly run: () => void;
}
