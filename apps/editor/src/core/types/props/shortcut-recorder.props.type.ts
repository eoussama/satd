import type { TNullable } from "@eoussama/core";
import type { IShortcut } from "@satd/keymap";



/**
 * @description
 * Props of the ShortcutRecorder component
 */
export interface IShortcutRecorderProps {

  /**
   * @description
   * The shortcut the button shows while nothing is recorded, as people read it,
   * or null for the button that adds a shortcut, which shows a plus
   */
  label: TNullable<string>;

  /**
   * @description
   * What the button is called, which says what it records and for which command
   */
  name: string;

  /**
   * @description
   * Called with the shortcut that was pressed
   *
   * @param shortcut - The shortcut
   */
  onRecord: (shortcut: IShortcut) => void;
}
