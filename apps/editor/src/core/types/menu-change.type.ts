/**
 * @description
 * What a menu tells of itself as it is about to open or close
 */
export interface IMenuChange {

  /**
   * @description
   * What it does so for
   */
  readonly event: Event;

  /**
   * @description
   * The word the menu has for why it does so
   */
  readonly reason: string;

  /**
   * @description
   * Keeps it as it is
   */
  readonly cancel: () => void;
}
