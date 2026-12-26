/**
 * @description
 * What is said of a part that is gone because a new version of the editor took the place of the one that shows
 */
const REPLACED = "SATD was updated since this window was opened. Reload to go on in the new version: your project is kept.";

/**
 * @description
 * What is said of a part that did not arrive
 */
const UNREACHED = "Check the connection and try again.";

/**
 * @description
 * Error returned when a part of the editor that is loaded once it is asked for could not be
 */
export class PartError extends Error {
  override name = "PartError";

  /**
   * @description
   * Whether the part is gone for good: a new version of the editor was published since this one was opened,
   * and only opening the editor again gets it
   */
  readonly isReplaced: boolean;

  /**
   * @description
   * Create a part error
   *
   * @param isReplaced - Whether a new version of the editor took the place of the one that shows
   */
  constructor(isReplaced: boolean) {
    super(isReplaced ? REPLACED : UNREACHED);
    this.isReplaced = isReplaced;
  }
}
