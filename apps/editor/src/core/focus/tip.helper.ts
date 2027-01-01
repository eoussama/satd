import { isPointerWorked } from "../utils/keyboard.ts";



/**
 * @description
 * What a tooltip tells as it is to open or close
 */
interface ITipChange {

  /**
   * @description
   * What it is about to do so for
   */
  readonly reason: string;

  /**
   * @description
   * Has it stay as it is
   */
  readonly cancel: () => void;
}

/**
 * @description
 * Keep a tooltip from opening over a button that was given the focus while the pointer does the work, as by a menu or a dialog that is closed with Escape.
 * Nobody asked for it, it would stay, and it would take the next Escape for itself. Who goes to the button with a key is told its name.
 *
 * @param isOpen - Whether it is to open
 * @param change - What it tells of that
 */
export function keepTipClosed(isOpen: boolean, change: ITipChange): void {
  if (isOpen && change.reason === "trigger-focus" && isPointerWorked()) {
    change.cancel();
  }
}
