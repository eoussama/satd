import type { TStorageFailure } from "../enums/storage-failure.enum.ts";

import { toError } from "@eoussama/core";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";



/**
 * @description
 * What each failure of the browser's storage is said as
 */
const MESSAGES: Readonly<Record<TStorageFailure, string>> = {
  [EStorageFailure.UNAVAILABLE]: "This browser keeps nothing: its storage is turned off, or does not answer.",
  [EStorageFailure.FULL]: "The storage of this browser is full. Make room under Game files in the settings.",
  [EStorageFailure.OUTDATED]: "A newer version of SATD is open in another window and has the storage of this browser. Reload this window.",
  [EStorageFailure.BLOCKED]: "An older version of SATD is open in another window and holds the storage of this browser. Close that window.",
  [EStorageFailure.UNREADABLE]: "What this browser kept cannot be read.",
  [EStorageFailure.ELSEWHERE]: "This browser keeps a later version of the project than this window has.",
  [EStorageFailure.FAILED]: "The storage of this browser failed.",
};

/**
 * @description
 * The names a browser gives the error of a storage that has no room left
 */
const FULL_NAMES: ReadonlyArray<string> = ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"];

/**
 * @description
 * Error returned when the browser did not keep or give back what it was asked to
 */
export class StorageError extends Error {
  override name = "StorageError";

  /**
   * @description
   * Why the browser did not keep or give back what it was asked to
   */
  readonly failure: TStorageFailure;

  /**
   * @description
   * Create the error, with a message that says what failed and, when the browser or the format said more, what it said
   *
   * @param failure - Why the browser did not keep or give back what it was asked to
   * @param detail - What the browser or the format said of it, nothing unless given
   */
  constructor(failure: TStorageFailure, detail: string = "") {
    super(detail === "" ? MESSAGES[failure] : `${MESSAGES[failure]} ${detail}`);

    this.failure = failure;
  }
}

/**
 * @description
 * Make a storage error of whatever the browser threw or reported. A storage error is kept as it is.
 * An error that says the storage has no room left is told as that, whatever the browser calls it and says of it,
 * and any other as the failure it is given, with what the browser says.
 *
 * @param thrown - What the browser threw or reported, which may be nothing at all
 * @param failure - What to take the error for when it does not say that the storage is full
 * @returns The storage error
 */
export function toStorageError(thrown: unknown, failure: TStorageFailure = EStorageFailure.FAILED): StorageError {
  if (thrown instanceof StorageError) {
    return thrown;
  }

  const error = toError(thrown ?? "");

  return FULL_NAMES.includes(error.name) ? new StorageError(EStorageFailure.FULL) : new StorageError(failure, error.message);
}
