import type { TNullable } from "@eoussama/core";
import type { TSheetProblemCode } from "@satd/dsl";

import { ESheetProblemCode } from "@satd/dsl";
import { t } from "@satd/language";
import { showHidden } from "../character/describe.helper.ts";
import { toMinus, toPlainText } from "../character/plain.helper.ts";



/**
 * @description
 * What stands in for the characters the dsl package quotes, to find where in its words they are
 */
const GAP = "\uE000";

/**
 * @description
 * Find what the package put into the one gap of something it says
 *
 * @param text - What it says, with the stand-in in the gap
 * @param message - What it said
 * @returns What is in the gap, or null when it said something else
 */
function readGap(text: string, message: string): TNullable<string> {
  const [before = "", after = ""] = text.split(GAP);
  const isSaid = message.length >= before.length + after.length && message.startsWith(before) && message.endsWith(after);

  return isSaid ? message.slice(before.length, message.length - after.length) : null;
}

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
  const run = code === ESheetProblemCode.UNEXPECTED_CHARACTER ? readGap(t("dsl.startStartsNothingASheetHasIt", { start: GAP }), message) : null;

  if (run === null) {
    return showHidden(message);
  }

  const unseen = readGap(t("dsl.aCharacterThatDoesNotShow", { code: GAP }), run);

  if (unseen !== null) {
    return t("sheet.thereIsACharacterHereThatDoes", { unseen });
  }

  const plain = toPlainText(toMinus(run)).trim();

  return plain !== run && plain !== ""
    ? showHidden(t("sheet.runWasSkippedWritePlainInIts", { run, plain }))
    : showHidden(t("sheet.runWasSkippedOnlyATextBetween", { run }));
}
