import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { TPawnIssueCode } from "../enums/index.ts";
import type { IPawnIssue, IPawnLocatedIssue, IPawnRange } from "../types/index.ts";

import { ESeverity } from "@satd/model";

import { EPawnIssueCode } from "../enums/index.ts";



/**
 * @description
 * How much each issue matters.
 * An error is what leaves the code or the TextDraw other than what was meant, or what does not compile.
 */
const SEVERITIES: Record<TPawnIssueCode, TSeverity> = {
  [EPawnIssueCode.UNENCODABLE_CHARACTER]: ESeverity.ERROR,
  [EPawnIssueCode.INVALID_NUMBER]: ESeverity.ERROR,
  [EPawnIssueCode.INEXACT_FLOAT]: ESeverity.WARNING,
  [EPawnIssueCode.NAME_CHANGED]: ESeverity.WARNING,
  [EPawnIssueCode.ADDED_TEXTDRAW]: ESeverity.WARNING,
  [EPawnIssueCode.ARRAY_FULL]: ESeverity.WARNING,
  [EPawnIssueCode.SHARED_VARIABLE]: ESeverity.WARNING,
  [EPawnIssueCode.UNDECLARED_VARIABLE]: ESeverity.WARNING,
  [EPawnIssueCode.SCRIPT_NAMES]: ESeverity.WARNING,
  [EPawnIssueCode.NO_GAMEMODE]: ESeverity.WARNING,
  [EPawnIssueCode.LINE_TOO_LONG]: ESeverity.ERROR,
  [EPawnIssueCode.FORMAT_ARGUMENTS]: ESeverity.ERROR,
  [EPawnIssueCode.ESCAPE_CHARACTER_CHANGED]: ESeverity.ERROR,
  [EPawnIssueCode.UNTERMINATED_COMMENT]: ESeverity.WARNING,
  [EPawnIssueCode.UNTERMINATED_STRING]: ESeverity.WARNING,
  [EPawnIssueCode.UNBALANCED_CALL]: ESeverity.WARNING,
  [EPawnIssueCode.COMPUTED_ARGUMENT]: ESeverity.WARNING,
  [EPawnIssueCode.UNKNOWN_BYTE]: ESeverity.WARNING,
  [EPawnIssueCode.ALIGNMENT_NOT_SET]: ESeverity.WARNING,
  [EPawnIssueCode.UNSUPPORTED_ALIGNMENT]: ESeverity.ERROR,
  [EPawnIssueCode.UNSUPPORTED_FONT]: ESeverity.ERROR,
  [EPawnIssueCode.TAG_MISMATCH]: ESeverity.WARNING,
  [EPawnIssueCode.NOT_FINITE]: ESeverity.ERROR,
  [EPawnIssueCode.UNRELIABLE_EXPONENT]: ESeverity.WARNING,
  [EPawnIssueCode.MISSING_ARGUMENT]: ESeverity.ERROR,
  [EPawnIssueCode.UNEXPECTED_ARGUMENT]: ESeverity.WARNING,
  [EPawnIssueCode.UNATTRIBUTED_CALL]: ESeverity.WARNING,
  [EPawnIssueCode.PLAYER_MISMATCH]: ESeverity.WARNING,
  [EPawnIssueCode.CREATE_IN_LOOP]: ESeverity.WARNING,
  [EPawnIssueCode.CONDITIONAL_CREATE]: ESeverity.WARNING,
};

/**
 * @description
 * The issues with code that was read all the same, as something it does not plainly say.
 * Every other issue with code is with something that was not read.
 */
const GUESSES: ReadonlyArray<TPawnIssueCode> = [
  EPawnIssueCode.UNKNOWN_BYTE,
  EPawnIssueCode.ALIGNMENT_NOT_SET,
  EPawnIssueCode.TAG_MISMATCH,
  EPawnIssueCode.UNRELIABLE_EXPONENT,
  EPawnIssueCode.PLAYER_MISMATCH,
  EPawnIssueCode.CREATE_IN_LOOP,
  EPawnIssueCode.CONDITIONAL_CREATE,
];

/**
 * @description
 * Make an issue, which matters as much as what went wrong does
 *
 * @param code - What went wrong
 * @param message - What went wrong and what was done about it
 * @param textdrawId - The id of the TextDraw the issue is with, if it is with one
 * @returns The issue, which has no place in any code
 */
export function createPawnIssue(code: TPawnIssueCode, message: string, textdrawId: TNullable<string> = null): IPawnIssue {
  return { code, severity: SEVERITIES[code], textdrawId, range: null, message };
}

/**
 * @description
 * Make an issue with code that was read, which says by what went wrong whether the code was guessed or not read
 *
 * @param code - What went wrong
 * @param message - What went wrong and what was done about it
 * @param range - Where the issue is in the code
 * @param textdrawId - The id of the TextDraw the issue is with, if it is with one
 * @returns The issue
 */
export function createLocatedIssue(code: TPawnIssueCode, message: string, range: IPawnRange, textdrawId: TNullable<string> = null): IPawnLocatedIssue {
  return { ...createPawnIssue(code, message, textdrawId), range, isGuess: GUESSES.includes(code) };
}
