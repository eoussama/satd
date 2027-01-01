import type { TNullable } from "@eoussama/core";

import type { TSaveStatus } from "../enums/save-status.enum.ts";
import type { TStorageFailure } from "../enums/storage-failure.enum.ts";
import type { ISaveReport } from "../types/save.type.ts";

import { t } from "@satd/language";
import { FAILURES } from "../consts/failure.const.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { ESaveTone } from "../enums/save-tone.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";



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
    const [text, hint] = FAILURES[failure ?? EStorageFailure.FAILED];

    return { tone: ESaveTone.FAILED, text, hint, actionable: true };
  }

  if (file !== null && behind) {
    return {
      tone: ESaveTone.BEHIND,
      text: t("project.fileHasUnsavedChanges", { file }),
      hint: t("project.thisBrowserKeepsEveryChangeTheFile"),
      actionable: true,
    };
  }

  if (status === ESaveStatus.SAVING) {
    return { tone: ESaveTone.BUSY, text: t("project.status.saving"), hint: t("project.theLastChangesAreBeingKeptIn"), actionable: false };
  }

  if (file === null) {
    return { tone: ESaveTone.DONE, text: t("project.status.saved"), hint: t("project.everyChangeIsKeptInThisBrowser"), actionable: false };
  }

  return status === ESaveStatus.FAILED
    ? { tone: ESaveTone.DONE, text: t("project.status.savedToFile", { file }), hint: t("project.theFileHasEveryChangeThisBrowser"), actionable: false }
    : { tone: ESaveTone.DONE, text: t("project.status.savedToFile", { file }), hint: t("project.theFileHasEveryChangeAndSo"), actionable: false };
}
