import type { TStorageFailure } from "../enums/storage-failure.enum.ts";

import { EStorageFailure } from "../enums/storage-failure.enum.ts";



/**
 * @description
 * What is said of each reason the browser did not keep the project: in a few words, and with what it means for the work
 * and what there is to do about it
 */
export const FAILURES: Readonly<Record<TStorageFailure, readonly [text: string, hint: string]>> = {
  [EStorageFailure.UNAVAILABLE]: [
    "Not saved: this browser keeps nothing",
    "Its storage is turned off, as it can be in a private window, or does not answer. Your work is only in this window: save it to a file to keep it.",
  ],
  [EStorageFailure.FULL]: [
    "Not saved: the storage of this browser is full",
    "Your last changes are only in this window. Save them to a file to keep them, or make room under Game files in the settings.",
  ],
  [EStorageFailure.OUTDATED]: [
    "Not saved: a newer SATD is open",
    "A newer version of SATD was opened in another window, and has the storage of this browser with your projects in it. What you change here is only in this window: save it to a file, then reload to go on with the newer version.",
  ],
  [EStorageFailure.BLOCKED]: [
    "Not saved: an older SATD is open",
    "A window with an older version of SATD keeps the storage of this browser, with your projects in it, from being opened. What you change here is only in this window: save it to a file first, then close that window and reload this one.",
  ],
  [EStorageFailure.UNREADABLE]: [
    "Not saved: the storage of this browser failed",
    "Your last changes are only in this window. Save them to a file to keep them.",
  ],
  [EStorageFailure.ELSEWHERE]: [
    "Not saved: this browser keeps a later version",
    "The project was changed in another window, or kept before this one opened. Reload to open it as it is kept. What this window has is only here: save it to a file first to keep it.",
  ],
  [EStorageFailure.FAILED]: [
    "Not saved: the storage of this browser failed",
    "Your last changes are only in this window. Save them to a file to keep them.",
  ],
};
