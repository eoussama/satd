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
 * What a toast carries for the toaster, beside what the toast manager knows of
 */
export interface IToastExtra {

  /**
   * @description
   * The second thing it offers, with what is done as its button is clicked
   */
  readonly other?: IToastAction;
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
   * A second thing it offers, which is less likely wanted, such as not to be told again. It stands beside the first one, and both under what the toast says.
   */
  readonly other?: IToastAction;

  /**
   * @description
   * How long the toast stays by itself, in milliseconds, which goes by what it is for unless given
   */
  readonly duration?: number;

  /**
   * @description
   * Whether the toast goes as another one comes, as one does that can be said another day. It never waits out of sight behind others for its turn then.
   */
  readonly givesWay?: boolean;

  /**
   * @description
   * Called once the toast is gone without having been taken up on anything it offers, after which that can no longer be done
   */
  readonly onExpire?: () => void;
}
