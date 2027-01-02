import type { TNullable } from "@eoussama/core";
import type { IPackedScreen } from "@satd/link";



/**
 * @description
 * The state of the links that are opened: the screen of one that waits for its password
 */
export interface ILinkState {

  /**
   * @description
   * The screen, or null where none was opened yet. It is kept while the dialog that asked for the password goes, which shows nothing else of it.
   */
  readonly locked: TNullable<IPackedScreen>;

  /**
   * @description
   * Keep a screen until its password is typed
   *
   * @param screen - The screen
   */
  readonly hold: (screen: IPackedScreen) => void;
}
