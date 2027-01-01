import type { TStorageFailure } from "../enums/storage-failure.enum.ts";
import type { IToastAction } from "../types/toast.type.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { FAILURES } from "../consts/failure.const.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { changeKeeping, findWork } from "../tabs/work.helper.ts";
import { dismissToast, notify } from "../toast/toast.helper.ts";
import { saveProjectFile } from "./file.helper.ts";
import { readProjectMark, toOtherMark } from "./mark.helper.ts";
import { isFileBehind } from "./snapshot.helper.ts";



/**
 * @description
 * A failure that was said and is not over
 */
interface ITold {

  /**
   * @description
   * The toast that said it
   */
  readonly toast: string;

  /**
   * @description
   * The id of the project the toast is about, which is the first of them
   */
  readonly named: string;

  /**
   * @description
   * The ids of the projects the browser does not keep for it
   */
  readonly projects: Set<string>;
}

/**
 * @description
 * Each failure that was said and is not over
 */
const told = new Map<TStorageFailure, ITold>();

/**
 * @description
 * What a failure means for a project that was just opened from a file, or saved to one: all of it is there
 */
const FILED_HINT = t("project.theProjectIsInItsFileAnd");

/**
 * @description
 * Check if the file of a project that is open has it as it is
 *
 * @param id - The id of the project
 * @returns True if it does, false when it is behind or the project has none
 */
function isFiled(id: string): boolean {
  const work = findWork(id);

  return work !== null && work.project.file !== null && !isFileBehind(work);
}

/**
 * @description
 * Tell what there is to do about a failure right from the toast that says it
 *
 * @param failure - Why the browser does not keep the project
 * @param isAtStake - Whether there is something the browser does not keep yet
 * @param id - The id of the project
 * @returns What the toast offers: the place where there is room to make, the file that keeps the work, or nothing while there is no work
 */
function toAction(failure: TStorageFailure, isAtStake: boolean, id: string): IToastAction | undefined {
  if (failure === EStorageFailure.FULL) {
    return { label: t("project.failure.makeRoom"), run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) };
  }

  return isAtStake ? { label: t("project.saveToAFile"), run: () => void saveProjectFile(false, id) } : undefined;
}

/**
 * @description
 * Say in a toast that the browser does not keep a project, why, and what that means for it and what to do about it. It is said once,
 * for however many of the projects that are open: the status bar and the tabs go on saying it, and it is said again only for another reason,
 * or once the browser had kept the project meanwhile. With several projects open it says which it is about.
 *
 * @param failure - Why the browser does not keep the project
 * @param isAtStake - Whether there is something the browser does not keep yet
 * @param id - The id of the project, which is the one being edited unless given
 */
export function announceFailure(failure: TStorageFailure, isAtStake: boolean, id: string = useProjectStore.getState().id): void {
  const known = told.get(failure);

  if (known?.projects.has(id) === true) {
    return;
  }

  withdrawFailure(id);

  if (known !== undefined) {
    known.projects.add(id);

    return;
  }

  const [text, hint] = FAILURES[failure];
  const name = useTabsStore.getState().tabs.length > 1 ? `${findWork(id)?.document.history.present.state.name}. ` : "";
  const toast = notify(`${name}${text}. ${isFiled(id) ? FILED_HINT : hint}`, { tone: EToastTone.ERROR, action: toAction(failure, isAtStake, id) });

  told.set(failure, { toast, named: id, projects: new Set([id]) });
}

/**
 * @description
 * Say that the browser keeps nothing of a project that is open, which it was asked to. All of the project is then
 * what there is to keep: it is tried again, and asked about before its tab is closed unless a file has it.
 *
 * @param failure - Why the browser does not keep it
 * @param id - The id of the project, which is the one being edited unless given
 */
export function announceUnkept(failure: TStorageFailure, id: string = useProjectStore.getState().id): void {
  const work = findWork(id);

  if (work !== null) {
    changeKeeping(id, { status: ESaveStatus.FAILED, failure, kept: toOtherMark(readProjectMark(work)) });
    announceFailure(failure, !isFiled(id), id);
  }
}

/**
 * @description
 * Take the toast that says that the browser does not keep a project away, once it does again, or the project is open no more.
 * One that is about another project stays. When it was about this one and there are others the browser does not keep for the same reason,
 * it is said again of the first of them that is tried again: what the toast says, and what it offers, is of one project.
 *
 * @param id - The id of the project, which is the one being edited unless given
 */
export function withdrawFailure(id: string = useProjectStore.getState().id): void {
  for (const [failure, { named, projects, toast }] of told) {
    if (projects.delete(id) && named === id) {
      dismissToast(toast);
      told.delete(failure);
    }
  }
}

/**
 * @description
 * Take the toast away once a file has everything the browser does not keep of the project that is on. The reason is not said again of it alone:
 * what is changed from then on is told of by the status bar. While there are others the browser does not keep it is said again of the next.
 */
export function quietFailure(): void {
  const { id } = useProjectStore.getState();

  for (const [failure, { named, projects, toast }] of told) {
    if (named === id) {
      dismissToast(toast);

      if (projects.size > 1) {
        told.delete(failure);
      }
    }
  }
}
