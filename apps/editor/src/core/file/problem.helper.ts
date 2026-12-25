/**
 * @description
 * What went wrong with a file, by the name the browser gives the error. What it says itself is written for who writes the page.
 */
const REASONS: ReadonlyMap<string, string> = new Map([
  ["NotFoundError", "It was moved, renamed or deleted."],
  ["NotReadableError", "Another program may have it open, or this browser may not read it."],
  ["InvalidStateError", "It was changed while it was read. Try again."],
  ["NoModificationAllowedError", "Another program has it open, or it cannot be written to."],
  ["NotAllowedError", "The browser did not let SATD use it."],
  ["SecurityError", "The browser did not let SATD use it."],
  ["QuotaExceededError", "There is no room left on the disk."],
]);

/**
 * @description
 * Say in plain words why a file or a folder of the user's could not be read or written
 *
 * @param error - What the browser gave
 * @returns Why, in a sentence: the words of the error itself where the browser has no name for what went wrong
 */
export function describeFileError(error: Error): string {
  return REASONS.get(error.name) ?? error.message;
}
