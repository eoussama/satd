import { showWithKeys } from "../ahead/ahead.helper.ts";
import { askForPart } from "../app/ask.helper.ts";
import { REPEAT_PART } from "../consts/part.const.ts";
import { REPEAT_TITLE } from "../consts/repeat.const.ts";



/**
 * @description
 * Repeat what is selected in a grid, whose numbers are asked for over the canvas. What does so is loaded ahead with the other parts of the editor.
 * Until it is there the numbers can be typed all the same.
 */
export function askForGrid(): void {
  const part = REPEAT_PART.get();

  if (part !== null) {
    part.openGrid();

    return;
  }

  void showWithKeys(askForPart(REPEAT_PART, REPEAT_TITLE, askForGrid), loaded => loaded.openGrid());
}
