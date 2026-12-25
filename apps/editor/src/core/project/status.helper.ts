import type { TNullable } from "@eoussama/core";

import type { TSaveStatus } from "../enums/save-status.enum.ts";
import type { TStorageFailure } from "../enums/storage-failure.enum.ts";
import type { ISaveReport } from "../types/save.type.ts";

import { ESaveStatus } from "../enums/save-status.enum.ts";
import { ESaveTone } from "../enums/save-tone.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";



/**
 * @description
 * What is said of each reason the browser did not keep the project
 */
const FAILURES: Readonly<Record<TStorageFailure, string>> = {
  [EStorageFailure.UNAVAILABLE]: "Not saved: this browser keeps nothing",
  [EStorageFailure.FULL]: "Not saved: the storage of this browser is full",
  [EStorageFailure.UNREADABLE]: "Not saved: the storage of this browser failed",
  [EStorageFailure.ELSEWHERE]: "Not saved: this browser keeps a later version of this project",
  [EStorageFailure.FAILED]: "Not saved: the storage of this browser failed",
};

/**
 * @description
 * What a project the browser did not keep means for the work, and what there is to do about it
 */
const LOST_HINT = "Your work is only in this window. Save it to a file to keep it.";

/**
 * @description
 * What it means that the browser keeps a later version of the project, and what there is to do about it
 */
const ELSEWHERE_HINT = "The project was changed in another window, or kept before this one opened. Reload to open it as it is kept. What this window has is only here: save it to a file to keep it.";

/**
 * @description
 * Tell what the status bar says of the saving of the project, the worst of it first.
 *
 * - A project the browser could not keep, with no file that has it as it is, is safe nowhere but in the window:
 *   that is said, with why.
 * - A project whose file is behind says so, with the name of the file. The browser keeps the changes all the same.
 * - A project that is being kept says that it is being saved.
 * - Otherwise everything is saved: to the file, when the project has one, and in the browser.
 *   A file that has every change is said to, even when the browser keeps none: the work is safe there.
 *
 * @param status - Whether the browser keeps the project as it is now
 * @param failure - Why the browser could not keep it, or null
 * @param file - What the file of the project is called, or null for a project that has none
 * @param behind - Whether the file does not have the project as it is now
 * @returns What to say, how it is to be taken, and whether saving to a file is what there is to do about it
 */
export function describeSaving(status: TSaveStatus, failure: TNullable<TStorageFailure>, file: TNullable<string>, behind: boolean): ISaveReport {
  if (status === ESaveStatus.FAILED && (file === null || behind)) {
    return {
      tone: ESaveTone.FAILED,
      text: FAILURES[failure ?? EStorageFailure.FAILED],
      hint: failure === EStorageFailure.ELSEWHERE ? ELSEWHERE_HINT : LOST_HINT,
      actionable: true,
    };
  }

  if (file !== null && behind) {
    return {
      tone: ESaveTone.BEHIND,
      text: `${file} has unsaved changes`,
      hint: "This browser keeps every change. The file is as it was last saved: save to write the changes to it.",
      actionable: true,
    };
  }

  if (status === ESaveStatus.SAVING) {
    return { tone: ESaveTone.BUSY, text: "Saving", hint: "The last changes are being kept in this browser.", actionable: false };
  }

  if (file === null) {
    return { tone: ESaveTone.DONE, text: "Saved", hint: "Every change is kept in this browser.", actionable: false };
  }

  return status === ESaveStatus.FAILED
    ? { tone: ESaveTone.DONE, text: `Saved to ${file}`, hint: "The file has every change. This browser keeps none of them.", actionable: false }
    : { tone: ESaveTone.DONE, text: `Saved to ${file}`, hint: "The file has every change, and so does this browser.", actionable: false };
}
