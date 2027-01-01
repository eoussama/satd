import type { IToastAction } from "./toast.type.ts";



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

  /**
   * @description
   * What can be done about it from what is said, or nothing unless given
   */
  readonly action?: IToastAction;

  /**
   * @description
   * Called once the clipboard has it, nothing unless given
   */
  readonly onCopied?: () => void;
}
