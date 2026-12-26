import type { ITextDraw } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { EAlignment, ESeverity, isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { describeUnknown } from "../character/describe.helper.ts";
import { ETextIssue } from "../enums/text-issue.enum.ts";
import { countSentBytes, toSentText } from "../textdraw/sent.helper.ts";



/**
 * @description
 * List what is good to know of the text of a TextDraw as the editor writes it. Nothing is wrong with either:
 * what shows on the canvas is what a player sees with the code the editor writes.
 *
 * - The spaces at its end are left out. A script that sets the text itself has to do the same, since the game loses a line for them:
 *   nothing says that the SA-MP server takes them away, and open.mp does not from a text that is set while it shows.
 * - A text with nothing in it is a blank line. An empty one would show nothing at all. So is one the game has no character of.
 *
 * @param textdraw - The TextDraw, as the document has it
 * @returns The notes
 */
function findNotes(textdraw: ITextDraw): Array<IEditorIssue> {
  const { font, id, text } = textdraw;

  if (isPreviewFont(font)) {
    return [];
  }

  if (countSentBytes(text) === 0) {
    // The text of a sprite names a texture, and one that names none is wrong, which the model says.
    return isSpriteFont(font)
      ? []
      : [{ code: ETextIssue.NOTHING_IN_IT, severity: null, textdrawId: id, message: `There is nothing ${text.trim() === "" ? "in" : "left of"} its text. It is written as _, a blank line: an empty text shows nothing, not even a box.` }];
  }

  if (!text.endsWith(" ")) {
    return [];
  }

  const isOne = !text.endsWith("  ");
  const loss = isSpriteFont(font) ? "its texture is not found" : "its last line is not drawn";

  return [{
    code: ETextIssue.SPACE_AT_END,
    severity: null,
    textdrawId: id,
    message: `The ${isOne ? "space at its end is" : "spaces at its end are"} left out. A script that sets this text has to do so too, or ${loss}.`,
  }];
}

/**
 * @description
 * Tell why a line of a centered or right aligned text stands beside the others, which the canvas shows as the game draws it.
 * The game counts a space at the end of a line as part of it, and takes one off every line of a right aligned text but the last,
 * whether it has one or not (docs/rendering/layout.md, "A space is counted with the word before it"). Both servers send such a text
 * as it is, and spaces are how a line is moved over on purpose, so the text is left as it is and this is a note.
 *
 * @param textdraw - The TextDraw, as the document has it
 * @returns The notes
 */
function findAside(textdraw: ITextDraw): Array<IEditorIssue> {
  const { alignment, font, id, text } = textdraw;

  if (!isTextFont(font) || alignment === EAlignment.LEFT) {
    return [];
  }

  const lines = toSentText(text).split(/~n~/i).map(line => line.replace(/~[^~]*~/g, ""));
  const isRight = alignment === EAlignment.RIGHT;
  const hasLetters = (line: string): boolean => /[^ _]/.test(line);
  const isTooFar = isRight && lines.slice(0, -1).some(line => hasLetters(line) && !line.endsWith(" "));
  const isMoved = (isRight ? lines.slice(-1) : lines).some(line => hasLetters(line) && line.endsWith(" "));
  const messages = [
    ...isTooFar ? ["In the game a ~n~ right after a letter moves a right aligned line a space to the right. A space before it undoes that."] : [],
    ...isMoved ? ["The game counts the space at the end of a line, and sets the line further left for it. Without it all are in line."] : [],
  ];

  return messages.map(message => ({ code: ETextIssue.LINE_ASIDE, severity: null, textdrawId: id, message }));
}

/**
 * @description
 * Tell of the characters of a text the game has none for, which the fonts know and the model does not
 *
 * @param textdraw - The TextDraw
 * @returns The issue, none if the game has all of the text or shows none
 */
function findUnknown(textdraw: ITextDraw): Array<IEditorIssue> {
  const { font, id, text } = textdraw;
  const message = isPreviewFont(font) ? null : describeUnknown(text);

  return message === null ? [] : [{ code: ETextIssue.UNKNOWN_CHARACTER, severity: ESeverity.WARNING, textdrawId: id, message }];
}

/**
 * @description
 * List what there is to say of the texts of a document that only the editor knows: the characters the game has none for,
 * and then what is good to know of how the texts are written
 *
 * @param textdraws - The TextDraws of the document
 * @returns What there is to say, each in the order of the document
 */
export function findTextIssues(textdraws: ReadonlyArray<ITextDraw>): Array<IEditorIssue> {
  return [...textdraws.flatMap(findUnknown), ...textdraws.flatMap(textdraw => [...findNotes(textdraw), ...findAside(textdraw)])];
}
