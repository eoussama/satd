import type { TNullable } from "@eoussama/core";

import type { ISheetWritten } from "../types/sheet.type.ts";



/**
 * @description
 * What is said of a project whose text was not the one of its document, and was brought to it
 */
export const OUTDATED_NOTE = "This text did not say what the TextDraws of the project are, as after another tool changed its file. It does now.";

/**
 * @description
 * What is said when a text of the user's had to be printed anew
 */
export const REPRINTED_NOTE = "This change has no place in the text as it was written, so all of the text was written anew. Undo brings it back.";

/**
 * @description
 * Say what the user is to know of what was written into the text: that values no longer follow a name or a sum,
 * or that all of it was printed anew
 *
 * @param written - What was written
 * @param isOwn - Whether something of the text is the user's
 * @returns The sentence, or null when there is nothing to say
 */
export function describeWritten(written: ISheetWritten, isOwn: boolean): TNullable<string> {
  const { detached, reprinted } = written;
  const [first] = detached;

  if (reprinted) {
    return isOwn ? REPRINTED_NOTE : null;
  }

  if (first === undefined) {
    return null;
  }

  return detached.length === 1
    ? `The ${first.property} of ${first.name} is a value of its own now, where it was a name or a sum.`
    : `${detached.length} values that were names or sums are values of their own now.`;
}
