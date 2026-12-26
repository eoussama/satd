import type { TNullable } from "@eoussama/core";

import type { TStorageFailure } from "../enums/storage-failure.enum.ts";
import type { IToastAction } from "../types/toast.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { FAILURES } from "../consts/failure.const.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { dismissToast, notify } from "../toast/toast.helper.ts";
import { saveProjectFile } from "./file.helper.ts";
import { readProjectMark, toOtherMark } from "./mark.helper.ts";
import { isFileBehind } from "./snapshot.helper.ts";



/**
 * @description
 * The failure that was said last and is not over, with the toast that said it, or null while the browser keeps the project
 */
let told: TNullable<{ readonly failure: TStorageFailure; readonly toast: string }> = null;

/**
 * @description
 * What a failure means for a project that was just opened from a file, or saved to one: all of it is there
 */
const FILED_HINT = "The project is in its file, and nowhere else: save to the file again after you change something.";

/**
 * @description
 * Check if the file of the project has it as it is
 *
 * @returns True if it does, false when it is behind or the project has none
 */
function isFiled(): boolean {
  return useProjectStore.getState().file !== null && !isFileBehind();
}

/**
 * @description
 * Tell what there is to do about a failure right from the toast that says it
 *
 * @param failure - Why the browser does not keep the project
 * @param isAtStake - Whether there is something the browser does not keep yet
 * @returns What the toast offers: the place where there is room to make, the file that keeps the work, or nothing while there is no work
 */
function toAction(failure: TStorageFailure, isAtStake: boolean): IToastAction | undefined {
  if (failure === EStorageFailure.FULL) {
    return { label: "Make room", run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) };
  }

  return isAtStake ? { label: "Save to a file", run: () => void saveProjectFile() } : undefined;
}

/**
 * @description
 * Say in a toast that the browser does not keep the project, why, and what that means for it and what to do about it. It is said once:
 * the status bar goes on saying it, and it is said again only for another reason, or once the browser had kept the project meanwhile.
 *
 * @param failure - Why the browser does not keep the project
 * @param isAtStake - Whether there is something the browser does not keep yet
 */
export function announceFailure(failure: TStorageFailure, isAtStake: boolean): void {
  if (told?.failure === failure) {
    return;
  }

  withdrawFailure();

  const [text, hint] = FAILURES[failure];

  told = { failure, toast: notify(`${text}. ${isFiled() ? FILED_HINT : hint}`, { tone: EToastTone.ERROR, action: toAction(failure, isAtStake) }) };
}

/**
 * @description
 * Say that the browser keeps nothing of the project this window shows, which it was asked to. All of the project is then
 * what there is to keep: it is tried again, and asked about before the project is left unless a file has it.
 *
 * @param failure - Why the browser does not keep it
 */
export function announceUnkept(failure: TStorageFailure): void {
  const { file, settle, report } = useProjectStore.getState();

  report(ESaveStatus.FAILED, failure);
  settle(toOtherMark(readProjectMark()), file);
  announceFailure(failure, !isFiled());
}

/**
 * @description
 * Take the toast that says that the browser does not keep the project away, once it does again
 */
export function withdrawFailure(): void {
  if (told !== null) {
    dismissToast(told.toast);
    told = null;
  }
}

/**
 * @description
 * Take the toast away once a file has everything the browser does not keep. The reason is not said again:
 * what is changed from then on is told of by the status bar.
 */
export function quietFailure(): void {
  if (told !== null) {
    dismissToast(told.toast);
  }
}
