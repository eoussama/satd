import type { TPawnIssueCode } from "@satd/pawn";

import { EPawnIssueCode } from "@satd/pawn";



/**
 * @description
 * What the names of the files code is read from end with: scripts, and files of text, which code is often passed around in
 */
export const SCRIPT_EXTENSIONS: ReadonlyArray<string> = [".pwn", ".inc", ".p", ".txt"];

/**
 * @description
 * What a file input is told of the files code is read from: those, and any other file of text
 */
export const SCRIPT_ACCEPT = [...SCRIPT_EXTENSIONS, "text/plain"].join(",");

/**
 * @description
 * The largest file code is read from, in bytes. The largest gamemodes are a part of it.
 */
export const SCRIPT_MAX_BYTES = 8 * 1024 * 1024;

/**
 * @description
 * How long code has to stay as it is before it is read, in milliseconds, so that it is not read for each letter that is typed
 */
export const READING_DELAY = 150;

/**
 * @description
 * What the pawn package says of code it did read, as something the code does not plainly say.
 * Whatever else it says is of something it could not read.
 */
export const GUESSES: ReadonlySet<TPawnIssueCode> = new Set<TPawnIssueCode>([
  EPawnIssueCode.ALIGNMENT_NOT_SET,
  EPawnIssueCode.TAG_MISMATCH,
  EPawnIssueCode.UNRELIABLE_EXPONENT,
  EPawnIssueCode.UNKNOWN_BYTE,
  EPawnIssueCode.CREATE_IN_LOOP,
  EPawnIssueCode.CONDITIONAL_CREATE,
]);

/**
 * @description
 * How tall a row of the list of the TextDraws that were found is, in CSS pixels
 */
export const FOUND_ROW_HEIGHT = 28;
