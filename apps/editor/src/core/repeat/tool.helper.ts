import type { TNullable } from "@eoussama/core";

import { showWithKeys } from "../ahead/ahead.helper.ts";
import { askForPart } from "../app/ask.helper.ts";
import { REPEAT_PART } from "../consts/part.const.ts";
import { REPEAT_TITLE } from "../consts/repeat.const.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * The button that opens the grid. It keeps the one that is open by itself, so a press on it is not one anywhere else, after which it would open the next.
 */
const BUTTON = `button[data-command="${ECommand.REPEAT_IN_GRID}"]`;

/**
 * @description
 * Check if something is the button that opens the grid, or is in it
 *
 * @param target - What a press or a key is on
 * @returns True if it is, false otherwise
 */
export function isInButton(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(BUTTON) !== null;
}

/**
 * @description
 * Repeat what is selected in a grid, whose numbers are asked for over the canvas. What does so is loaded ahead with the other parts of the editor.
 * Until it is there the numbers can be typed all the same. A press of the pointer gives up on it, as one that is open is kept by it, but not one on its button:
 * the second of a double click asks for no other.
 */
export function askForGrid(): void {
  const part = REPEAT_PART.get();

  if (part !== null) {
    part.openGrid();

    return;
  }

  void showWithKeys(askForPart(REPEAT_PART, REPEAT_TITLE, askForGrid), loaded => loaded.openGrid(), { isElsewhere: ({ target }) => !isInButton(target) });
}
