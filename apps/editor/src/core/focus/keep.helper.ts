import type { TNullable } from "@eoussama/core";

import { findCanvas } from "../utils/focus.ts";
import { isKeyboardWorked } from "../utils/keyboard.ts";
import { findDialogStart, isUnderDialog } from "./area.helper.ts";
import { isReachable, listStops } from "./stops.helper.ts";



/**
 * @description
 * What had the focus, and where it was: what can have the focus before it, in each thing it is in
 */
export interface IPlace {

  /**
   * @description
   * What had the focus
   */
  readonly element: Element;

  /**
   * @description
   * What it is in, from the smallest up to what a panel holds under its header, the part of the editor or the dialog, with the stops of the Tab key that come before it there
   */
  readonly path: ReadonlyArray<{ readonly root: Element; readonly before: ReadonlyArray<Element> }>;

  /**
   * @description
   * Whether it is in a part of the editor, and not in something that opens over it and gives the focus back by itself
   */
  readonly isInArea: boolean;

  /**
   * @description
   * The dialog it is in, or null when it is in none
   */
  readonly dialog: TNullable<Element>;
}

/**
 * @description
 * What the focus stays in when what has it goes away: a part of the editor, what a panel holds under its header, or a dialog.
 * An emptied panel has only its header and its edge left, which are in the place of nothing that was in it.
 */
const BOUNDS = "[data-area], [data-area-start], [data-slot=dialog-content], [data-slot=alert-dialog-content], [data-slot=popover-content]";

/**
 * @description
 * Note where something is among what can have the focus, for what is in its place to be found once it went away
 *
 * @param element - What has the focus
 * @returns Its place
 */
export function toPlace(element: Element): IPlace {
  const bound = element.closest(BOUNDS);
  const path: Array<IPlace["path"][number]> = [];
  let root = bound === null ? null : element.parentElement;

  while (root !== null) {
    const stops = listStops(root);

    path.push({ root, before: stops.slice(0, Math.max(0, stops.findIndex(stop => stop === element))) });
    root = root === bound ? null : root.parentElement;
  }

  const isInArea = bound !== null && bound.closest("[data-area]") !== null;

  return { element, path, isInArea, dialog: isInArea ? null : bound };
}

/**
 * @description
 * Find what is in the place of something that had the focus and went away, which is what comes after the last of what was before it:
 * what came in its stead, or else what was after it. Where nothing is it is what was before it.
 * It is looked for in the smallest thing it was in that is still there.
 *
 * @param place - The place
 * @returns What can have the focus, or null when nothing around the place can
 */
function findHeir(place: IPlace): TNullable<HTMLElement> {
  for (const { root, before } of place.path) {
    const stops = root.isConnected ? listStops(root) : [];
    const from = stops.findLastIndex(stop => before.includes(stop)) + 1;
    const heir = [...stops.slice(from), ...stops.slice(0, from).reverse()].find(isReachable);

    if (heir !== undefined) {
      return heir;
    }
  }

  return null;
}

/**
 * @description
 * Give the focus to what is in the place of something that had it and went away, and to the canvas where nothing is in its part of the editor,
 * or to the dialog that lies over that, as from a toast that was dismissed beside one
 *
 * @param place - Where it was
 */
export function fillPlace(place: IPlace): void {
  (findHeir(place) ?? (place.isInArea ? findDialogStart() ?? findCanvas() : null))?.focus({ preventScroll: true });
}

/**
 * @description
 * Keep the focus from being lost for whoever works from the keyboard. What has it can go away with what it was pressed for: a button that removes its row,
 * a row that is no longer in the list, a button that is disabled once there is nothing left to do. A browser then gives the focus to the page,
 * and the Tab key starts over from its top. Here it goes to what is in the place of what went, and to the canvas where nothing is.
 *
 * What gives the focus away by itself is left to it, and so is a press of the pointer: whoever clicked is not in the middle of a list of stops,
 * and a letter they press next is a shortcut and not for the field that happens to be there.
 *
 * It is kept in a dialog as well, which is gone to where the Tab key went under it from a toast.
 *
 * @returns Stops the keeping
 */
export function keepFocus(): () => void {
  let place: TNullable<IPlace> = null;

  /**
   * @description
   * Note where the focus is, each time it goes somewhere
   *
   * @param event - The focus going there
   */
  const onFocus = (event: FocusEvent): void => {
    if (isKeyboardWorked() && isUnderDialog(event)) {
      findDialogStart()?.focus();

      return;
    }

    // What a dialog takes from something that just went away in it is not where the focus was.
    if (place !== null && place.dialog === event.target && !isReachable(place.element)) {
      return;
    }

    place = event.target instanceof Element && event.target !== document.body ? toPlace(event.target) : null;
  };

  const observer = new MutationObserver(() => {
    if (place === null || isReachable(place.element)) {
      return;
    }

    const lost = place;
    const { activeElement } = document;

    // A dialog takes the focus itself where something in it loses it, which is no better than the page: its keyboard starts over as well.
    const isLost = activeElement === null || activeElement === document.body || activeElement === lost.element || activeElement === lost.dialog;

    place = null;

    if (isLost && isKeyboardWorked()) {
      fillPlace(lost);
    }
  });

  document.addEventListener("focusin", onFocus);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "hidden"] });

  return () => {
    document.removeEventListener("focusin", onFocus);
    observer.disconnect();
  };
}
