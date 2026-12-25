import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A question the editor asks before doing something that cannot be taken back, or that the user may not have meant
 */
export interface IQuestion {

  /**
   * @description
   * What is asked, in a few words
   */
  readonly title: string;

  /**
   * @description
   * What going ahead does, and what it loses
   */
  readonly message: string;

  /**
   * @description
   * What the button that goes ahead says, such as "Delete"
   */
  readonly confirm: string;

  /**
   * @description
   * Whether going ahead loses something, which the button that does it shows
   */
  readonly destructive: boolean;

  /**
   * @description
   * What the button of the other way to go ahead says, such as "Don't save", or null when there is only one way
   */
  readonly alternative: TNullable<string>;
}
