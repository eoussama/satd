import type { TSheetProblemCode } from "@satd/dsl";

import { ESheetProblemCode } from "@satd/dsl";
import { showHidden } from "../character/describe.helper.ts";
import { toMinus, toPlainText } from "../character/plain.helper.ts";



/**
 * @description
 * What the dsl package says after characters it skipped, which it quotes first
 */
const SKIPPED = " starts nothing a sheet has. It was skipped.";

/**
 * @description
 * What the package calls characters that do not show, with the number of the first
 */
const UNSEEN = /^A character that does not show, (U\+[\dA-F]+),$/;

/**
 * @description
 * Say what is wrong with the text of a document, as the package says it, so that whoever reads it finds what is meant and knows what to do:
 * a character that does not show goes by its number, and one that was skipped is told with what to write in its place, or where it can stand
 *
 * @param code - What is wrong
 * @param message - What the package says
 * @returns What to say
 */
export function explainProblem(code: TSheetProblemCode, message: string): string {
  if (code !== ESheetProblemCode.UNEXPECTED_CHARACTER || !message.endsWith(SKIPPED)) {
    return showHidden(message);
  }

  const run = message.slice(0, -SKIPPED.length);
  const [, unseen] = UNSEEN.exec(run) ?? [];

  if (unseen !== undefined) {
    return `There is a character here that does not show (${unseen}). It was skipped: delete it.`;
  }

  const plain = toPlainText(toMinus(run)).trim();

  return plain !== run && plain !== ""
    ? showHidden(`${run} was skipped. Write ${plain} in its place.`)
    : showHidden(`${run} was skipped. Only a text between double quotes can have it.`);
}
