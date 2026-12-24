import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { TPawnIssueCode } from "../enums/index.ts";
import type { IPawnIssue, IPawnRange } from "../types/index.ts";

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
  [EPawnIssueCode.NAME_CHANGED]: ESeverity.WARNING,
  [EPawnIssueCode.LINE_TOO_LONG]: ESeverity.ERROR,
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
  [EPawnIssueCode.UNRELIABLE_EXPONENT]: ESeverity.WARNING,
  [EPawnIssueCode.MISSING_ARGUMENT]: ESeverity.ERROR,
  [EPawnIssueCode.UNEXPECTED_ARGUMENT]: ESeverity.WARNING,
  [EPawnIssueCode.UNATTRIBUTED_CALL]: ESeverity.WARNING,
  [EPawnIssueCode.CREATE_IN_LOOP]: ESeverity.WARNING,
  [EPawnIssueCode.CONDITIONAL_CREATE]: ESeverity.WARNING,
};

/**
 * @description
 * Make an issue, which matters as much as what went wrong does
 *
 * @param code - What went wrong
 * @param message - What went wrong and what was done about it
 * @param textdrawId - The id of the TextDraw the issue is with, if it is with one
 * @param range - Where the issue is in the code that was read, if code was read
 * @returns The issue
 */
export function createPawnIssue(code: TPawnIssueCode, message: string, textdrawId: TNullable<string> = null, range: TNullable<IPawnRange> = null): IPawnIssue {
  return { code, severity: SEVERITIES[code], textdrawId, range, message };
}
