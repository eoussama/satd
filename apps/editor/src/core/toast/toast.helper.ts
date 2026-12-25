import type { TNullable } from "@eoussama/core";

import type { IToastOptions } from "../types/toast.type.ts";

import { Toast } from "@base-ui/react/toast";
import { TOAST_ACTION_DURATION, TOAST_DURATION } from "../consts/toast.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { createId } from "../utils/id.ts";



/**
 * @description
 * What holds the toasts of the editor. Anything can add one, a command as well as a component,
 * and the toaster shows what it holds.
 */
export const toastManager = Toast.createToastManager();

/**
 * @description
 * The toasts that were asked for before anything showed them, each as what adds it once something does.
 * It is null while the toasts are shown, and nothing waits.
 */
let waiting: TNullable<Array<() => void>> = [];

/**
 * @description
 * Start showing the toasts: the ones asked for so far are added now, and the ones asked for from now on as they are.
 * It is called once the editor shows, by what stands over the toaster. Until then a toast has nowhere to show,
 * and one that says the project could not be opened is asked for before the editor is there at all.
 *
 * @returns Stops the showing, after which toasts wait again
 */
export function showToasts(): () => void {
  const asked = waiting ?? [];

  waiting = null;
  asked.forEach(add => add());

  return () => {
    waiting ??= [];
  };
}

/**
 * @description
 * Show a toast: a line that says what just happened, over the bottom of the window.
 * One that says something was done goes away by itself after a moment, a little later when it offers to do something.
 * One that says something could not be done stays until it is dismissed, and is announced at once.
 * A toast that offers to do something goes away as soon as it is taken up on it.
 * One asked for before the editor shows waits for it.
 *
 * @param message - What the toast says
 * @param options - What it is for and what it offers to do, nothing unless given
 * @returns The id of the toast, by which it is dismissed
 */
export function notify(message: string, options: IToastOptions = {}): string {
  const { tone = EToastTone.INFO, action, onExpire } = options;
  const error = tone === EToastTone.ERROR;
  const id = createId();
  let isTaken = false;

  /**
   * @description
   * Do what the toast offers, and take the toast away
   */
  const onAction = (): void => {
    isTaken = true;
    toastManager.close(id);
    action?.run();
  };

  /**
   * @description
   * Hand the toast to what holds the toasts
   */
  const add = (): void => {
    toastManager.add({
      id,
      description: message,
      type: tone,
      priority: error ? "high" : "low",
      timeout: error ? 0 : action === undefined ? TOAST_DURATION : TOAST_ACTION_DURATION,
      onClose: () => isTaken || onExpire?.(),
      actionProps: action === undefined ? undefined : { children: action.label, onClick: onAction },
    });
  };

  if (waiting === null) {
    add();
  }
  else {
    waiting.push(add);
  }

  return id;
}

/**
 * @description
 * Take a toast away before it goes by itself
 *
 * @param id - The id of the toast, as notify returned it
 */
export function dismissToast(id: string): void {
  toastManager.close(id);
}
