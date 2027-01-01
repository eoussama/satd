import { t } from "@satd/language";



/**
 * @description
 * What went wrong with a file, by the name the browser gives the error. What it says itself is written for who writes the page.
 */
const REASONS: ReadonlyMap<string, string> = new Map([
  ["NotFoundError", t("file.itWasMovedRenamedOrDeleted")],
  ["NotReadableError", t("file.anotherProgramMayHaveItOpenOr")],
  ["InvalidStateError", t("file.itWasChangedWhileItWasRead")],
  ["NoModificationAllowedError", t("file.anotherProgramHasItOpenOrIt")],
  ["NotAllowedError", t("file.theBrowserDidNotLetSatdUse")],
  ["SecurityError", t("file.theBrowserDidNotLetSatdUse")],
  ["QuotaExceededError", t("file.thereIsNoRoomLeftOnThe")],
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
