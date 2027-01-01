import type { TStorageFailure } from "../enums/storage-failure.enum.ts";

import { t } from "@satd/language";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";



/**
 * @description
 * What is said of each reason the browser did not keep the project: in a few words, and with what it means for the work
 * and what there is to do about it
 */
export const FAILURES: Readonly<Record<TStorageFailure, readonly [text: string, hint: string]>> = {
  [EStorageFailure.UNAVAILABLE]: [
    t("failure.notSavedThisBrowserKeepsNothing"),
    t("failure.itsStorageIsTurnedOffAsIt"),
  ],
  [EStorageFailure.FULL]: [
    t("failure.notSavedTheStorageOfThisBrowser"),
    t("failure.yourLastChangesAreOnlyInThis"),
  ],
  [EStorageFailure.OUTDATED]: [
    t("failure.notSavedANewerSatdIsOpen"),
    t("failure.aNewerVersionOfSatdWasOpened"),
  ],
  [EStorageFailure.BLOCKED]: [
    t("failure.notSavedAnOlderSatdIsOpen"),
    t("failure.aWindowWithAnOlderVersionOf"),
  ],
  [EStorageFailure.UNREADABLE]: [
    t("failure.notSavedTheStorageOfThisBrowser2"),
    t("failure.yourLastChangesAreOnlyInThis2"),
  ],
  [EStorageFailure.ELSEWHERE]: [
    t("failure.notSavedThisBrowserKeepsALater"),
    t("failure.theProjectWasChangedInAnotherWindow"),
  ],
  [EStorageFailure.FAILED]: [
    t("failure.notSavedTheStorageOfThisBrowser2"),
    t("failure.yourLastChangesAreOnlyInThis2"),
  ],
};
