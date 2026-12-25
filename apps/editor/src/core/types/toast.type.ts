import type { TToastTone } from "../enums/toast-tone.enum.ts";



/**
 * @description
 * What a toast offers to do about what it says, such as taking it back
 */
export interface IToastAction {

  /**
   * @description
   * What the button of the action says, such as "Undo"
   */
  readonly label: string;

  /**
   * @description
   * Do it. The toast goes away as it is clicked.
   */
  readonly run: () => void;
}

/**
 * @description
 * What a toast shows beside its message
 */
export interface IToastOptions {

  /**
   * @description
   * What the toast is for, which is to say something was done unless given
   */
  readonly tone?: TToastTone;

  /**
   * @description
   * What the toast offers to do about what it says, nothing unless given
   */
  readonly action?: IToastAction;

  /**
   * @description
   * Called once the toast is gone without having been taken up on what it offers, after which that can no longer be done
   */
  readonly onExpire?: () => void;
}
