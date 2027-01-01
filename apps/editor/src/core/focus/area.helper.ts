import type { TNullable } from "@eoussama/core";

import { findCanvas } from "../utils/focus.ts";
import { workKeyboard } from "../utils/keyboard.ts";
import { isReachable, listStops } from "./stops.helper.ts";



/**
 * @description
 * The parts of the editor, marked with `data-area`: the top bar, the panels, the bar over the stage, the toolbox, the canvas, the status bar and the toasts.
 * A dialog that stands over them is the one part there is beside the toasts.
 */
const AREAS = "[data-area]";

/**
 * @description
 * The toasts, which are at hand beside a dialog as well
 */
const TOASTS = "[data-area=toasts]";

/**
 * @description
 * A dialog that is open and keeps the focus to itself
 */
const DIALOGS = "[data-slot=dialog-content][data-open], [data-slot=alert-dialog-content][data-open]";

/**
 * @description
 * A menu or a list of choices that is open. It has the keys until it is closed, and would stay open behind the focus.
 */
const CHOICES = "[role=menu][data-open], [data-slot=select-content][data-open]";

/**
 * @description
 * Where in a part of the editor the keyboard starts: under the header of a panel, whose buttons are gone back to.
 * One within another is where it starts rather, as the list of layers is under the search over it.
 */
const START = "[data-area-start]";

/**
 * @description
 * Find what has the focus first in a part of the editor
 *
 * @param area - The part
 * @returns The element, or null when nothing in the part can have it
 */
function findStart(area: Element): TNullable<HTMLElement> {
  const starts = [...area.querySelectorAll(START)].reverse();

  return [...starts, area].flatMap(listStops).find(isReachable) ?? null;
}

/**
 * @description
 * Find what has the focus first in the dialog that stands over the editor. Nothing under it is to have the keys, whatever a toast beside it does with them.
 *
 * @returns The element, or null while no dialog is open
 */
export function findDialogStart(): TNullable<HTMLElement> {
  const dialog = [...document.querySelectorAll(DIALOGS)].at(-1);

  return dialog === undefined ? null : findStart(dialog);
}

/**
 * @description
 * Check if the focus went under a dialog that is open, to a part of the editor that is not at hand then, as the Tab key takes it there from a toast
 * and from the bars of the browser. The dialog keeps it only from what is gone to from within it.
 *
 * @param event - The focus going somewhere
 * @returns True if it did, false otherwise
 */
export function isUnderDialog(event: FocusEvent): boolean {
  const { relatedTarget, target } = event;
  const area = target instanceof Element ? target.closest<HTMLElement>(AREAS) : null;
  const isFromBeside = relatedTarget === null || (relatedTarget instanceof Element && relatedTarget.closest(TOASTS) !== null);

  return area !== null && !area.matches(TOASTS) && isFromBeside && document.querySelector(DIALOGS) !== null;
}

/**
 * @description
 * Give the focus to the next part of the editor or the one before, and go around at the ends. What has nothing to give it to is passed over,
 * as an empty list is. While nothing has the focus it is counted from the canvas, where the keys go then.
 * While a menu or a list of choices is open the focus stays in it.
 *
 * @param step - 1 for the next part, and -1 for the one before
 */
export function goToArea(step: 1 | -1): void {
  if (document.querySelector(CHOICES) !== null) {
    return;
  }

  const dialogs = [...document.querySelectorAll(DIALOGS)];
  const found = [...dialogs.slice(-1), ...document.querySelectorAll(AREAS)].filter(area => dialogs.length === 0 || dialogs.includes(area) || area.matches(TOASTS));
  const areas = found.flatMap((area) => {
    const start = findStart(area);

    return start === null ? [] : [{ area, start }];
  });
  const active = document.activeElement === document.body ? findCanvas() : document.activeElement;
  const from = areas.findIndex(({ area }) => area.contains(active));
  const next = areas[from === -1 ? 0 : (from + step + areas.length) % areas.length];

  if (next !== undefined) {
    workKeyboard();
    next.start.focus();
  }
}
