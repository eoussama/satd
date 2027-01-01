import type { IDialogState } from "../types/state/dialog-state.type.ts";
import type { IRest } from "../types/support.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { isField } from "../commands/shortcut.helper.ts";
import { isCovered } from "../dialog/dialog.helper.ts";



/**
 * @description
 * What lies over the editor for a while: a dialog, a picker, a card or a question, a menu, a list of choices, what says a file can be dropped, and another toast, also one that waits its turn
 */
const FLOATING = "[role=dialog], [role=alertdialog], [role=menu], [data-slot=select-content], [data-slot=drop-overlay], [data-slot=toast]";

/**
 * @description
 * What tells that somebody does something: a key, a press, the wheel, two fingers on a trackpad, which Safari tells of in events of its own,
 * a file that is dragged over the window, and coming back to it
 */
const SIGNS = ["keydown", "pointerdown", "pointermove", "pointerup", "pointercancel", "wheel", "gesturestart", "gesturechange", "dragover", "focus"] as const;

/**
 * @description
 * Check if somebody is writing or drawing: what is typed goes to a field, wherever on the page that is, a tool is taken up, or something is dragged or measured on the canvas
 *
 * @returns True if they are, false otherwise
 */
function isAtWork(): boolean {
  const { carried, drag, isMeasuring, tool } = useToolStore.getState();

  return isField(document.activeElement) || tool !== null || drag !== null || carried !== null || isMeasuring;
}

/**
 * @description
 * Check if somebody has something open that takes all of the editor, as the preview, a dialog and the command menu do, or is shown around in it
 *
 * @param state - What the editor shows over itself
 * @returns True if they have, false otherwise
 */
export function isTakenUp(state: IDialogState): boolean {
  return isCovered(state) || state.tour !== null;
}

/**
 * @description
 * Check if nothing goes on in the editor now that something nobody asked for would be in the way of: nothing lies over it, nobody is shown around,
 * nobody is writing or drawing, and somebody is looking at it, with a network to follow a link
 *
 * @returns True if nothing does, false otherwise
 */
export function isMomentFree(): boolean {
  return document.visibilityState === "visible"
    && document.hasFocus()
    && navigator.onLine
    && !isTakenUp(useDialogStore.getState())
    && !isAtWork()
    && document.querySelector(FLOATING) === null;
}

/**
 * @description
 * Watch for how long nobody did anything in this window. The pointer that only moves over it does nothing, and one that is held down does all the time.
 *
 * @returns What tells for how long, and stops the watching
 */
export function watchRest(): IRest {
  let last = Date.now();
  let isHeld = false;

  /**
   * @description
   * Take note that somebody does something
   *
   * @param event - What tells so
   */
  const onSign = (event: Event): void => {
    const wasHeld = isHeld;

    if (event instanceof PointerEvent) {
      isHeld = event.type !== "pointercancel" && event.buttons !== 0;
    }

    if (event.type !== "pointermove" || wasHeld) {
      last = Date.now();
    }
  };

  SIGNS.forEach(sign => window.addEventListener(sign, onSign, { capture: true, passive: true }));

  return {
    read: () => isHeld ? 0 : Date.now() - last,
    stop: () => SIGNS.forEach(sign => window.removeEventListener(sign, onSign, true)),
  };
}
