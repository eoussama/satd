import type { TNullable } from "@eoussama/core";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { holdFocus } from "./field.helper.ts";



/**
 * @description
 * A menu or the list of a select that is open, which closes for the command menu
 */
const OPEN_LISTS = "[role='menu'], [role='listbox']:not([data-shortcuts])";

/**
 * @description
 * How many menus can be open one in the other at most
 */
const MENU_DEPTH = 3;

/**
 * @description
 * How many frames a menu that closes is given to hand the focus back
 */
const CLOSING_FRAMES = 20;

/**
 * @description
 * Open the command menu, and hold what has the focus as it is until the menu closes
 *
 * @param level - The id of what opens the level it is to open on, or null for the first one
 */
function openMenu(level: TNullable<string>): void {
  holdFocus();
  useDialogStore.getState().openMenu(level);
}

/**
 * @description
 * Check if a menu, or the list of a select, has the focus
 *
 * @returns True if one does, false otherwise
 */
function isInList(): boolean {
  return document.activeElement?.closest(OPEN_LISTS) != null;
}

/**
 * @description
 * Close whatever menu has the focus, the way Escape closes it, and open the command menu once it has handed the focus back to its button
 *
 * @param level - The id of what opens the level it is to open on, or null for the first one
 */
function takeOverList(level: TNullable<string>): void {
  let frames = CLOSING_FRAMES;

  /**
   * @description
   * Open the command menu, or wait for another frame
   */
  const next = (): void => {
    if (isInList() && frames-- > 0) {
      requestAnimationFrame(next);
    }
    else {
      openMenu(level);
    }
  };

  for (let depth = 0; depth < MENU_DEPTH; depth++) {
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  }

  requestAnimationFrame(next);
}

/**
 * @description
 * Open the command menu on one of its levels, for a command that has something typed there. A menu that is open closes first,
 * and in the middle of a drag nothing opens.
 *
 * @param level - The id of what opens the level, or null for the first one
 */
export function openMenuOn(level: TNullable<string>): void {
  if (isInList()) {
    takeOverList(level);
  }
  else if (useDocumentStore.getState().history.gesture === null) {
    openMenu(level);
  }
}

/**
 * @description
 * Open the command menu, or close it when it is open. The field that is typed in as it opens is held as it is until it closes.
 * A menu that is open closes first: it gives the focus back to its button, which has it again once the command menu closes.
 * It does not open in the middle of a drag, such as that of a number over its field: what the drag changes would be put back
 * with the values that are gone through.
 */
export function toggleMenu(): void {
  if (useDialogStore.getState().menu) {
    useDialogStore.getState().closeMenu();
  }
  else {
    openMenuOn(null);
  }
}
