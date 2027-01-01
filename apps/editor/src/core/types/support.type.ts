import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What the browser keeps for the reminder that a tip can be left: how much the editor was used, and what was answered
 */
export interface ITipRecord {

  /**
   * @description
   * On how many different days the editor was used, as far as they are counted
   */
  readonly days: number;

  /**
   * @description
   * The last of those days, by its number on the calendar of the user, or null before the first
   */
  readonly day: TNullable<number>;

  /**
   * @description
   * How often something was taken out of the editor: Pawn code that was copied or downloaded, or a project that was saved as a file, as far as that is counted
   */
  readonly uses: number;

  /**
   * @description
   * When the reminder showed last, in milliseconds since the first of January 1970, or null if it never did
   */
  readonly shownAt: TNullable<number>;

  /**
   * @description
   * When the page a tip is left on was opened last from the editor, in the same way, or null if it never was
   */
  readonly tippedAt: TNullable<number>;

  /**
   * @description
   * Whether the user said not to be reminded, which holds for good
   */
  readonly isOff: boolean;
}

/**
 * @description
 * What watches for how long nobody did anything in the window
 */
export interface IRest {

  /**
   * @description
   * Tell for how long nobody did, which is not at all while something is held down
   *
   * @returns How long, in milliseconds
   */
  readonly read: () => number;

  /**
   * @description
   * Stop the watching
   */
  readonly stop: () => void;
}
