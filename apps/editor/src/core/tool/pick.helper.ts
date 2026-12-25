import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { IDocumentState } from "../types/state/document-state.type.ts";

import { CLICK_SLOP } from "../consts/stage.const.ts";



/**
 * @description
 * A press of the pointer on the canvas, as far as selecting goes
 */
export interface IPick {

  /**
   * @description
   * The id of the TextDraw the press is on, or null when it is on none
   */
  readonly found: TNullable<string>;

  /**
   * @description
   * Whether that TextDraw was selected before the press. What a click then does waits for the button to be released:
   * until then the press may be the start of a drag of everything that is selected.
   */
  readonly wasSelected: boolean;

  /**
   * @description
   * What is selected once the button is down
   */
  readonly selection: ReadonlyArray<string>;
}

/**
 * @description
 * A click that picked a TextDraw alone
 */
export interface IPickedPlace {

  /**
   * @description
   * Where the click was, in CSS pixels from the corner of the stage
   */
  readonly place: IPoint;

  /**
   * @description
   * The id of the TextDraw it left selected
   */
  readonly id: string;

  /**
   * @description
   * The id of the TextDraw that was selected before, when the click went from that one to the one below it, or null
   */
  readonly from: TNullable<string>;

  /**
   * @description
   * What had been done to the document by then. Once anything else is done, or undone, the next click there is a first one again.
   */
  readonly history: IDocumentState["history"];
}

/**
 * @description
 * Check if two places are the same to a hand
 *
 * @param first - A place, in CSS pixels
 * @param second - Another place
 * @returns True if they are no further apart than a hand trembles, false otherwise
 */
export function isSamePlace(first: IPoint, second: IPoint): boolean {
  return Math.hypot(first.x - second.x, first.y - second.y) <= CLICK_SLOP;
}

/**
 * @description
 * Tell what a press on the canvas selects as the button goes down: the TextDraw on top there, alone, or besides what is selected
 * when a key adds to it. A press on nothing selects nothing, unless a key is held.
 *
 * A TextDraw a click reached under others stays the one a press takes hold of, for as long as it is what is selected:
 * it was reached to be moved, and the one that hides it is not what is meant. One that was selected any other way is not held on to:
 * a button that lies on a selected panel is what a press on it takes.
 *
 * @param stack - The ids of the TextDraws under the pointer, from the one on top down
 * @param selection - What is selected
 * @param adds - Whether Shift, Control or Command is held, which adds to what is selected
 * @param reached - The id of the TextDraw the last click reached under another, or null
 * @returns The press
 */
export function pickOnPress(stack: ReadonlyArray<string>, selection: ReadonlyArray<string>, adds: boolean, reached: TNullable<string>): IPick {
  const isHeld = reached !== null && !adds && selection.length === 1 && selection[0] === reached && stack.includes(reached);
  const found = isHeld ? reached : stack[0] ?? null;

  if (found === null) {
    return { found, wasSelected: false, selection: adds ? selection : [] };
  }

  if (selection.includes(found)) {
    return { found, wasSelected: true, selection };
  }

  return { found, wasSelected: false, selection: adds ? [...selection, found] : [found] };
}

/**
 * @description
 * Tell what a click selects once the button is released where it was pressed.
 *
 * - With a key that adds held, a click on a TextDraw that was selected takes it out.
 * - A click on one of several that are selected selects it alone.
 * - A click on the one that is selected, where the click before it was, reaches the one below it there, and after the lowest
 *   the one on top again.
 * - Any other click has selected what it does as the button went down.
 *
 * @param pick - The press
 * @param stack - The ids of the TextDraws under the pointer, from the one on top down
 * @param adds - Whether a key that adds to what is selected was held
 * @param isAgain - Whether the click before it was in the same place and left selected what is selected, with nothing done since
 * @returns What is selected after the click
 */
export function pickOnClick(pick: IPick, stack: ReadonlyArray<string>, adds: boolean, isAgain: boolean): ReadonlyArray<string> {
  const { found, wasSelected, selection } = pick;
  const [top] = stack;

  if (found === null || top === undefined || !wasSelected) {
    return selection;
  }

  if (adds) {
    return selection.filter(id => id !== found);
  }

  if (selection.length > 1 || !isAgain) {
    return [top];
  }

  return [stack[(stack.indexOf(found) + 1) % stack.length] ?? top];
}
