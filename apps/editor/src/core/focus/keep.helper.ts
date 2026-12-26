import type { TNullable } from "@eoussama/core";

import { findCanvas } from "../utils/focus.ts";
import { isKeyboardWorked } from "../utils/keyboard.ts";
import { isReachable, listStops } from "./stops.helper.ts";



/**
 * @description
 * What had the focus, and where it was: its place among what can have the focus in each thing it is in, the smallest first
 */
interface IPlace {

  /**
   * @description
   * What had the focus
   */
  readonly element: Element;

  /**
   * @description
   * What it is in, up to the part of the editor or the dialog, and how many stops of the Tab key come before it there
   */
  readonly path: ReadonlyArray<{ readonly root: Element; readonly index: number }>;

  /**
   * @description
   * Whether it is in a part of the editor, and not in something that opens over it and gives the focus back by itself
   */
  readonly isInArea: boolean;
}

/**
 * @description
 * What the focus stays in when what has it goes away: a part of the editor, or a dialog
 */
const BOUNDS = "[data-area], [data-slot=dialog-content], [data-slot=alert-dialog-content], [data-slot=popover-content]";

/**
 * @description
 * Note where something is among what can have the focus
 *
 * @param element - What has the focus
 * @returns Its place
 */
function toPlace(element: Element): IPlace {
  const bound = element.closest(BOUNDS);
  const path: Array<IPlace["path"][number]> = [];
  let root = bound === null ? null : element.parentElement;

  while (root !== null) {
    path.push({ root, index: listStops(root).findIndex(stop => stop === element) });
    root = root === bound ? null : root.parentElement;
  }

  return { element, path, isInArea: bound?.matches("[data-area]") === true };
}

/**
 * @description
 * Find what is in the place of something that had the focus and went away: what came in its stead, or else what was after it, or before it,
 * looked for in the smallest thing it was in that is still there
 *
 * @param place - The place
 * @returns What can have the focus, or null when nothing around the place can
 */
function findHeir(place: IPlace): TNullable<HTMLElement> {
  for (const { root, index } of place.path) {
    const stops = root.isConnected ? listStops(root) : [];
    const from = Math.max(0, index);
    const heir = [...stops.slice(from), ...stops.slice(0, from).reverse()].find(isReachable);

    if (heir !== undefined) {
      return heir;
    }
  }

  return null;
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
    place = event.target instanceof Element && event.target !== document.body ? toPlace(event.target) : null;
  };

  const observer = new MutationObserver(() => {
    if (place === null || isReachable(place.element)) {
      return;
    }

    const lost = place;
    const { activeElement } = document;

    place = null;

    if ((activeElement === null || activeElement === document.body || activeElement === lost.element) && isKeyboardWorked()) {
      (findHeir(lost) ?? (lost.isInArea ? findCanvas() : null))?.focus({ preventScroll: true });
    }
  });

  document.addEventListener("focusin", onFocus);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "hidden"] });

  return () => {
    document.removeEventListener("focusin", onFocus);
    observer.disconnect();
  };
}
