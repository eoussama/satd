import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { IDocumentState } from "../types/state/document-state.type.ts";

import { CLICK_SLOP, SECOND_CLICK_TIME } from "../consts/stage.const.ts";
import { isSameSelection } from "../document/selection.helper.ts";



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
   * When it was, in milliseconds
   */
  readonly time: number;

  /**
   * @description
   * The ids of the TextDraws that were there, from the one on top down
   */
  readonly stack: ReadonlyArray<string>;

  /**
   * @description
   * The id of the TextDraw it left selected
   */
  readonly id: string;

  /**
   * @description
   * The id of the TextDraw that was selected there before, when the click went from that one to another, or null
   */
  readonly from: TNullable<string>;

  /**
   * @description
   * What had been done to the document by then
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
 * Check if a click is a second one: one that says that the TextDraw the click before it picked is not the one that is meant.
 * It has to come right after that one, before what was picked has been looked at, worked on and forgotten. So it is not one
 *
 * - when some time has passed. Whoever clicks what has been selected for a while expects it to stay selected.
 * - when it is in another place, or something else is there by now: a TextDraw was hidden, locked or moved.
 * - when something was done to the document, or undone, or something else is selected.
 *
 * Whatever else comes between two clicks ends it as well, and is for whoever hears of it to tell: a key, a press anywhere else,
 * a drag, a pan or a zoom, another window.
 *
 * @param picked - The click before it, or null when there is none to be second to
 * @param next - The click, with what is there and what was selected before it
 * @returns True if it is a second click, false when it is a first one
 */
export function isSecondClick(picked: TNullable<IPickedPlace>, next: Pick<IPickedPlace, "place" | "time" | "stack" | "history"> & { readonly previous: ReadonlyArray<string> }): picked is IPickedPlace {
  return picked !== null
    && next.time - picked.time <= SECOND_CLICK_TIME
    && isSamePlace(picked.place, next.place)
    && picked.history === next.history
    && isSameSelection(next.previous, [picked.id])
    && isSameSelection(next.stack, picked.stack);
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
 * - A second click, right after another in the same place, reaches the one below the one that is selected, and after the lowest
 *   the one on top again. One that comes later selects the one on top.
 * - Any other click has selected what it does as the button went down.
 *
 * @param pick - The press
 * @param stack - The ids of the TextDraws under the pointer, from the one on top down
 * @param adds - Whether a key that adds to what is selected was held
 * @param isAgain - Whether it is a second click, right after another in the same place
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
