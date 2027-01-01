import type { TNullable } from "@eoussama/core";

import type { IDialogState } from "../types/state/dialog-state.type.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
import { TIP_DURATION, TIP_LOOK, TIP_PATIENCE, TIP_REST } from "../consts/support.const.ts";
import { dismissToast, notify } from "../toast/toast.helper.ts";
import { isReminderDue } from "./due.helper.ts";
import { isMomentFree, isTakenUp, watchRest } from "./moment.helper.ts";
import { changeTip, readTip } from "./storage.helper.ts";
import { leaveTip } from "./tip.helper.ts";



/**
 * @description
 * Gives up on the moment that is looked for, or does nothing while none is
 */
let giveUp: () => void = () => {};

/**
 * @description
 * The toast that reminded last, which can be gone by now, or null before the first
 */
let shown: TNullable<string> = null;

/**
 * @description
 * Take the reminder away, if it shows
 */
function takeAway(): void {
  if (shown !== null) {
    dismissToast(shown);
    shown = null;
  }
}

/**
 * @description
 * Take the reminder away that shows, and look for no moment for one, as somebody has the answer to it
 */
export function endReminder(): void {
  giveUp();
  takeAway();
}

/**
 * @description
 * Take the reminder away once another window has the answer to it
 *
 * @param event - What another window changed of what the browser keeps
 */
function onStorage(event: StorageEvent): void {
  const record = event.key === TIP_STORAGE_KEY ? readTip() : null;

  if (shown !== null && record !== null && (record.isOff || (record.tippedAt ?? 0) >= (record.shownAt ?? 0))) {
    endReminder();
  }
}

/**
 * @description
 * Take the reminder away as somebody opens something that takes all of the editor. Over the preview it would hide a part of the screen players see.
 *
 * @param state - What the editor shows over itself
 */
function onDialogs(state: IDialogState): void {
  if (isTakenUp(state)) {
    takeAway();
  }
}

/**
 * @description
 * Show the reminder, unless another window did meanwhile or has the answer to it. That it shows is noted first:
 * where the browser does not keep that, it would come again and again, so it does not come at all.
 */
function show(): void {
  const now = Date.now();
  const record = changeTip(kept => isReminderDue(kept, now) ? { ...kept, shownAt: now } : kept);

  if (record?.shownAt !== now) {
    return;
  }

  // Each is there once, however often this is called.
  window.addEventListener("storage", onStorage);
  useDialogStore.subscribe(onDialogs);
  shown = notify(t("support.satdIsFreeIfItSavesYou"), {
    action: { label: t("support.leaveATip"), run: leaveTip },
    other: { label: t("support.dontRemindMe"), run: () => void changeTip(kept => ({ ...kept, isOff: true })) },
    duration: TIP_DURATION,
    givesWay: true,
  });
}

/**
 * @description
 * Remind somebody that a tip can be left, as soon as what they just did is over and nothing else goes on. Where no such moment comes for a while it is let go of,
 * until the next time something is taken out of the editor. Asked for again meanwhile it is looked for anew.
 */
export function remind(): void {
  giveUp();

  const since = Date.now();
  const rest = watchRest();
  const timer = window.setInterval(() => {
    const waited = Date.now() - since;

    // Less than nothing is a clock that was set back.
    if (waited < 0 || waited > TIP_PATIENCE) {
      giveUp();
    }
    else if (rest.read() >= TIP_REST && isMomentFree()) {
      giveUp();
      show();
    }
  }, TIP_LOOK);

  giveUp = () => {
    window.clearInterval(timer);
    rest.stop();
  };
}
