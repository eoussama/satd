import type { TNullable } from "@eoussama/core";

import type { TIssueCode, TSeverity } from "../enums/index.ts";
import type { IIssue } from "../types/index.ts";

import { MAX_NAME_LENGTH } from "../consts/index.ts";
import { EIssueCode, ESeverity } from "../enums/index.ts";
import { isVariableName } from "./name.helper.ts";



/**
 * @description
 * How much each issue matters
 */
const SEVERITIES: Record<TIssueCode, TSeverity> = {
  [EIssueCode.TEXT_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.UNMATCHED_TILDE]: ESeverity.ERROR,
  [EIssueCode.TILDE_CODE_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.KEY_TOKEN_IN_LONG_TEXT]: ESeverity.ERROR,
  [EIssueCode.UNKNOWN_KEY_ACTION]: ESeverity.ERROR,
  [EIssueCode.NEW_LINE_TOKEN_TOO_LONG]: ESeverity.WARNING,
  [EIssueCode.BUTTON_TOKEN_TOO_LONG]: ESeverity.WARNING,
  [EIssueCode.EMPTY_TEXT]: ESeverity.ERROR,
  [EIssueCode.LEADING_ASTERISK]: ESeverity.ERROR,
  [EIssueCode.EMBEDDED_COLOR]: ESeverity.WARNING,
  [EIssueCode.SPRITE_WITHOUT_COLON]: ESeverity.ERROR,
  [EIssueCode.SPRITE_TEXT_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.SPRITE_WITH_SLASH]: ESeverity.ERROR,
  [EIssueCode.SPRITE_LIBRARY_TOO_LONG]: ESeverity.WARNING,
  [EIssueCode.NOT_CLICKABLE]: ESeverity.WARNING,
  [EIssueCode.NON_FINITE_NUMBER]: ESeverity.ERROR,
  [EIssueCode.INVALID_COLOR]: ESeverity.ERROR,
  [EIssueCode.NUMBER_OUT_OF_RANGE]: ESeverity.WARNING,
  [EIssueCode.DUPLICATE_ID]: ESeverity.ERROR,
  [EIssueCode.INVALID_NAME]: ESeverity.ERROR,
  [EIssueCode.DUPLICATE_NAME]: ESeverity.ERROR,
  [EIssueCode.TOO_MANY_GLOBAL_TEXTDRAWS]: ESeverity.ERROR,
  [EIssueCode.TOO_MANY_PLAYER_TEXTDRAWS]: ESeverity.ERROR,
  [EIssueCode.TOO_MANY_TEXTURES]: ESeverity.WARNING,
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
export function toIssue(textdrawId: TNullable<string>, code: TIssueCode, message: string): IIssue {
  return { code, severity: SEVERITIES[code], textdrawId, message };
}

/**
 * @description
 * Check a name against what a Pawn variable can be named, since a TextDraw is exported as the variable its name is
 *
 * @param textdrawId - The id of the TextDraw the name is for
 * @param name - The name to check
 * @returns The issue with the name, none if a Pawn variable can have it
 */
export function validateVariableName(textdrawId: string, name: string): Array<IIssue> {
  return isVariableName(name)
    ? []
    : [toIssue(textdrawId, EIssueCode.INVALID_NAME, `${JSON.stringify(name)} is not a name a Pawn variable can have. A name is made of the letters a to z in either case, digits, underscores and at signs. It starts with a letter or an underscore, is ${MAX_NAME_LENGTH} characters long at most, and is neither an underscore alone nor a name Pawn has a use for already, such as new or true.`)];
}
