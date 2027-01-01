import { openPage } from "../app/link.helper.ts";
import { TIP_URL } from "../consts/about.const.ts";
import { REMINDER_PART } from "../consts/part.const.ts";
import { changeTip } from "./storage.helper.ts";



/**
 * @description
 * Take note that somebody went to leave a tip, so that nobody reminds them of it for a good while. Every way there calls it, and it holds in every window.
 * A reminder that shows goes with it.
 */
export function noteTip(): void {
  changeTip(record => ({ ...record, tippedAt: Date.now() }));
  REMINDER_PART.get()?.endReminder();
}

/**
 * @description
 * Open the page a tip is left on in a tab of its own, unless there is no network, which is said then
 */
export function leaveTip(): void {
  if (openPage(TIP_URL)) {
    noteTip();
  }
}
