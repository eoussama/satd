import type { TNullable } from "@eoussama/core";

import type { TIssueCode, TSeverity } from "../enums/index.ts";
import type { IIssue, ITextDraw } from "../types/index.ts";

import { MAX_KEY_TOKEN_TEXT_LENGTH, MAX_TEXT_LENGTH, MAX_TILDE_CODE_LENGTH } from "../consts/index.ts";
import { EIssueCode, ESeverity } from "../enums/index.ts";
import { isPreviewFont, isTextFont } from "./font.helper.ts";



/**
 * @description
 * How much each issue matters
 */
const SEVERITIES: Record<TIssueCode, TSeverity> = {
  [EIssueCode.TEXT_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.UNMATCHED_TILDE]: ESeverity.ERROR,
  [EIssueCode.TILDE_CODE_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.KEY_TOKEN_IN_LONG_TEXT]: ESeverity.ERROR,
  [EIssueCode.EMPTY_TEXT]: ESeverity.ERROR,
  [EIssueCode.LEADING_ASTERISK]: ESeverity.ERROR,
  [EIssueCode.EMBEDDED_COLOR]: ESeverity.WARNING,
};

/**
 * @description
 * Make an issue, which matters as much as its rule does
 *
 * @param textdrawId - The id of the TextDraw the issue is with, or null when it is with the document as a whole
 * @param code - The rule the issue breaks
 * @param message - What is wrong and what comes of it
 * @returns The issue
 */
function toIssue(textdrawId: TNullable<string>, code: TIssueCode, message: string): IIssue {
  return { code, severity: SEVERITIES[code], textdrawId, message };
}

/**
 * @description
 * Check the tildes of a text the way the game reads them: the first opens a pair, the next closes it, and so on.
 * A pair left open counts as unmatched only, however long it runs.
 *
 * @param textdrawId - The id of the TextDraw the text belongs to
 * @param text - The text to check
 * @returns The issues with the tildes of the text
 */
function validateTildes(textdrawId: string, text: string): Array<IIssue> {
  const parts = text.split("~");
  const codes = parts.filter((_, index) => index % 2 === 1);
  const isUnmatched = parts.length % 2 === 0;
  const pairs = isUnmatched ? codes.slice(0, -1) : codes;
  const issues: Array<IIssue> = [];

  if (isUnmatched) {
    issues.push(toIssue(textdrawId, EIssueCode.UNMATCHED_TILDE, "The text has an odd number of tildes. The game shows \"Error: unmatched tilde\" in its place."));
  }

  if (pairs.some(pair => pair.length > MAX_TILDE_CODE_LENGTH)) {
    issues.push(toIssue(textdrawId, EIssueCode.TILDE_CODE_TOO_LONG, `A pair of tildes holds more than ${MAX_TILDE_CODE_LENGTH} characters. The game shows "Error: unmatched tilde" in place of the text.`));
  }

  if (text.length > MAX_KEY_TOKEN_TEXT_LENGTH && codes.some(code => /^k/i.test(code))) {
    issues.push(toIssue(textdrawId, EIssueCode.KEY_TOKEN_IN_LONG_TEXT, `The text holds a key token and is longer than ${MAX_KEY_TOKEN_TEXT_LENGTH} bytes. The game shows "Error: can't use k-codes in long string" in its place.`));
  }

  return issues;
}

/**
 * @description
 * Check the text of a TextDraw against what the server and the game do to a text.
 * How long it is counts for every font, its tildes for every font but the model preview, which draws no text,
 * and the rest for the fonts that draw text.
 *
 * @param textdraw - The TextDraw to check
 * @returns The issues with the text
 */
function validateText(textdraw: ITextDraw): Array<IIssue> {
  const { font, id, text } = textdraw;
  const issues: Array<IIssue> = [];

  if (text.length > MAX_TEXT_LENGTH) {
    issues.push(toIssue(id, EIssueCode.TEXT_TOO_LONG, `The text is ${text.length} bytes long, and ${MAX_TEXT_LENGTH} is the most. open.mp cuts the rest off, and the game shows nothing of a TextDraw it receives with a longer text.`));
  }

  if (!isPreviewFont(font)) {
    issues.push(...validateTildes(id, text));
  }

  if (!isTextFont(font)) {
    return issues;
  }

  if (/^ *$/.test(text)) {
    issues.push(toIssue(id, EIssueCode.EMPTY_TEXT, "The text is empty, or is only spaces, which open.mp strips. The game draws nothing of an empty text, the box included. An underscore draws a blank."));
  }

  if (text.startsWith("*")) {
    issues.push(toIssue(id, EIssueCode.LEADING_ASTERISK, "The text starts with an asterisk, and the game draws nothing of such a text, the box included."));
  }

  if (/\{[\da-f]{6}\}/i.test(text)) {
    issues.push(toIssue(id, EIssueCode.EMBEDDED_COLOR, "The text holds a color written as {RRGGBB}, which does not color a TextDraw. A token such as ~r~ does."));
  }

  return issues;
}

/**
 * @description
 * List what the game or the server would refuse, drop or distort in a TextDraw, as far as the TextDraw alone tells.
 * A length in bytes is counted in UTF-16 code units, which is the game's count for every character of its own
 * 8-bit set. Whether a character is in that set is for the fonts to tell.
 *
 * @param textdraw - The TextDraw to check
 * @returns The issues with the TextDraw, none if the game takes it as it is
 */
export function validateTextDraw(textdraw: ITextDraw): Array<IIssue> {
  return validateText(textdraw);
}
