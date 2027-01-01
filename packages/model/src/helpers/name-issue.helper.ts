import type { IDocument, IIssue } from "../types/index.ts";

import { EIssueCode } from "../enums/index.ts";
import { toIssue, validateVariableName } from "./issue.helper.ts";



/**
 * @description
 * List what keeps a TextDraw of a document from taking a name, without checking anything else of the document:
 * the name is not one a Pawn variable can have, or another TextDraw of the document has it already.
 * Any other TextDraw counts, whether it comes before or after, where validateDocument tells of the later one only.
 * The name is taken as it is given: names differ by their case, and by the spaces around them.
 *
 * @param document - The document the TextDraw is in, or is about to be added to
 * @param textdrawId - The id of the TextDraw to name, which is the one TextDraw that may have the name already
 * @param name - The name it would take
 * @returns The issues with the name, none if the TextDraw can take it
 */
export function validateName(document: IDocument, textdrawId: string, name: string): Array<IIssue> {
  const isTaken = document.textdraws.some(textdraw => textdraw.id !== textdrawId && textdraw.name === name);

  return [
    ...validateVariableName(textdrawId, name),
    ...(isTaken ? [toIssue(textdrawId, EIssueCode.DUPLICATE_NAME, `Another TextDraw is named ${name} too, so the two would be exported as one Pawn variable.`)] : []),
  ];
}
