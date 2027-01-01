import type { TNullable } from "@eoussama/core";

import { listCodes } from "@satd/layout";
import { insertVerbatim } from "../character/typing.helper.ts";
import { runCommand } from "../commands/command.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { workKeyboard } from "../utils/keyboard.ts";



/*
 * What the row of dots does in the field the words are selected in, be it the one in the properties or the one behind a text on the canvas.
 * The browser does all of it, as if it were typed, so that its own undo takes it back.
 */

/**
 * @description
 * What a row of dots is
 */
const ROW = "[data-slot=color-dots]";

/**
 * @description
 * Check if something is a row of dots or in one
 *
 * @param target - What has the focus, or is about to
 * @returns True if it is, false otherwise
 */
export function isInDots(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(ROW) !== null;
}

/**
 * @description
 * Do something in a field that has to have the focus for it, and give that back to what had it, as a dot that was pressed with a key
 *
 * @param field - The field
 * @param act - What to do
 */
function actIn(field: HTMLTextAreaElement, act: () => void): void {
  const active = document.activeElement;

  if (active !== field) {
    field.focus({ preventScroll: true });
  }

  act();

  // It can have gone elsewhere by now, as where the text went away with what was taken back.
  if (active !== field && document.activeElement === field && active instanceof HTMLElement && active !== document.body) {
    active.focus({ preventScroll: true });
  }
}

/**
 * @description
 * Have a field hold something else, as one change that its undo takes back, with the same words selected. What is changed is typed over together with the words,
 * for them to be selected again after that undo. A code goes whole: what is typed after the undo would be within it otherwise.
 *
 * @param field - The field
 * @param value - What it is to hold
 * @param start - Where the words start in that
 * @param end - Where they end
 */
export function retype(field: HTMLTextAreaElement, value: string, start: number, end: number): void {
  const { selectionEnd, selectionStart, value: before } = field;
  let from = 0;
  let after = 0;

  while (from < selectionStart && before[from] === value[from]) {
    from++;
  }

  while (after < before.length - selectionEnd && before.at(-1 - after) === value.at(-1 - after)) {
    after++;
  }

  for (const { end: last, start: first } of listCodes(before)) {
    from = first < from && from < last ? first : from;
    after = first < before.length - after && before.length - after < last ? before.length - last : after;
  }

  actIn(field, () => {
    if (value !== before) {
      // What is selected anew is a change of its own for an undo, and not more of what was typed before it.
      field.setSelectionRange(from, before.length - after);
      insertVerbatim(field, value.slice(from, value.length - after));
    }

    field.setSelectionRange(start, end);
  });
}

/**
 * @description
 * Take back what was done last in a field, or do it again. Where nothing was typed in it yet that is up to the document.
 *
 * @param field - The field
 * @param isRedo - Whether it is done again
 */
export function travel(field: HTMLTextAreaElement, isRedo: boolean): void {
  actIn(field, () => {
    if (field.hasAttribute("data-settled")) {
      runCommand(isRedo ? ECommand.REDO : ECommand.UNDO);
    }
    else {
      document.execCommand(isRedo ? "redo" : "undo");
    }
  });
}

/**
 * @description
 * Take the keys to a row of dots: to the one that is on, or to the first
 *
 * @param row - What the row is in, or null while it is not on the page
 */
export function goToDots(row: TNullable<ParentNode>): void {
  const dot = row?.querySelector<HTMLElement>("button[aria-pressed=true]") ?? row?.querySelector("button");

  workKeyboard();
  dot?.focus({ preventScroll: true });
}
