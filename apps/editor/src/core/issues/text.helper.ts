import type { ITextDraw } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { isPreviewFont, isSpriteFont } from "@satd/model";
import { ETextIssue } from "../enums/text-issue.enum.ts";
import { countSentBytes } from "../textdraw/sent.helper.ts";



/**
 * @description
 * List what is good to know of the text of a TextDraw as the editor writes it. Nothing is wrong with either:
 * what shows on the canvas is what a player sees with the code the editor writes.
 *
 * - The spaces at its end are left out. A script that sets the text itself has to do the same, since the game loses a line for them:
 *   the SA-MP server sends a text as it is given, and so does open.mp when a text that is on the screen is set.
 * - A text with nothing in it is a blank line. An empty one would show nothing at all.
 *
 * @param textdraw - The TextDraw, as the document has it
 * @param textdraw.font
 * @param textdraw.id
 * @param textdraw.text
 * @returns The notes
 */
function findNotes(textdraw: ITextDraw): Array<IEditorIssue> {
  const { font, id, text } = textdraw;

  if (isPreviewFont(font)) {
    return [];
  }

  if (countSentBytes(text) === 0) {
    return [{ code: ETextIssue.NOTHING_IN_IT, severity: null, textdrawId: id, message: "There is nothing in its text, so it is written as _, a blank line. An empty text would show nothing, not even its box." }];
  }

  if (!text.endsWith(" ")) {
    return [];
  }

  const isOne = !text.endsWith("  ");
  const loss = isSpriteFont(font) ? "the game does not find the texture" : "the game does not draw the last line";

  return [{
    code: ETextIssue.SPACE_AT_END,
    severity: null,
    textdrawId: id,
    message: `The ${isOne ? "space at its end is" : "spaces at its end are"} left out of the code. A script that sets this text itself has to leave ${isOne ? "it" : "them"} out too, or ${loss}.`,
  }];
}

/**
 * @description
 * List what there is to say of the texts of a document that only the editor knows, from how it writes them
 *
 * @param textdraws - The TextDraws of the document
 * @returns What there is to say, in the order of the document
 */
export function findTextIssues(textdraws: ReadonlyArray<ITextDraw>): Array<IEditorIssue> {
  return textdraws.flatMap(findNotes);
}
