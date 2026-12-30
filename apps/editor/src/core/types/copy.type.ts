/**
 * @description
 * A text that goes to the clipboard
 */
export interface ICopy {

  /**
   * @description
   * The text
   */
  readonly text: string;

  /**
   * @description
   * What is said once the clipboard has it
   */
  readonly said: string;
}
