/**
 * @description
 * Props of the MenuKeys component
 */
export interface IMenuKeysProps {

  /**
   * @description
   * How many rows there are to go to
   */
  count: number;

  /**
   * @description
   * What Enter does to the row that is on, in a word, or null when it does nothing
   */
  enter: string | null;

  /**
   * @description
   * Whether there is a level to go back to
   */
  isNested: boolean;
}
