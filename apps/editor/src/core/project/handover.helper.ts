import type { TNullable } from "@eoussama/core";

import type { IProjectMark } from "../types/project.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useNoticeStore } from "../../state/notice.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/settings.const.ts";
import { NOTICES_STORAGE_KEY } from "../consts/storage.const.ts";
import { HOLD_WAIT } from "../consts/window.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EAway } from "../enums/away.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { readProjectRecord } from "../storage/projects.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { listenToWindows, tellWindows } from "../window/channel.helper.ts";
import { takeProject } from "../window/claim.helper.ts";
import { holdProject, isHeld, watchLosses } from "../window/hold.helper.ts";
import { hasOnlyHere, keepEveryChange, leaveField } from "./autosave.helper.ts";
import { saveProjectFile } from "./file.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { showKept, startProject } from "./session.helper.ts";
import { putShownBack } from "./shown.helper.ts";
import { toProjectFile } from "./tie.helper.ts";



/**
 * @description
 * What this window had of the project another one took over
 */
interface ILeft {

  /**
   * @description
   * The id of the project
   */
  readonly id: string;

  /**
   * @description
   * What the project held then, all of which the browser kept
   */
  readonly mark: IProjectMark;

  /**
   * @description
   * When the browser kept it, in milliseconds since the first of January 1970
   */
  readonly updatedAt: number;
}

let left: TNullable<ILeft> = null;

/**
 * @description
 * Read what the project this window shows is called
 *
 * @returns The name of its document
 */
function readName(): string {
  return useDocumentStore.getState().history.present.state.name;
}

/**
 * @description
 * Leave the project this window edits to another one that goes on with it. It goes on showing, under what says where it is,
 * and whatever was open over it is closed.
 *
 * @param id - The id of the project
 */
function giveUp(id: string): void {
  const { id: current, projects, away, leave, report } = useProjectStore.getState();
  const { closeSettings, closeCustoms, closeDialog, closeMenu, answer } = useDialogStore.getState();

  if (id !== current || away !== null) {
    return;
  }

  putShownBack();

  const isUnkept = hasOnlyHere();

  left = isUnkept ? null : { id, mark: readProjectMark(), updatedAt: projects.find(project => project.id === id)?.updatedAt ?? 0 };

  answer(EAnswer.CANCEL);
  closeMenu();
  closeSettings();
  closeCustoms();
  closeDialog();

  // The status bar goes on saying what is only here, under the question what to do about it.
  if (isUnkept) {
    report(ESaveStatus.FAILED, EStorageFailure.ELSEWHERE);
  }

  leave(isUnkept ? EAway.UNKEPT : EAway.TAKEN);
}

/**
 * @description
 * Answer a window that is about to take the project of this one over. What is being typed in a field is taken as typed,
 * and everything the browser has yet to keep is kept first. When that fails the project stays here.
 *
 * @param id - The id of the project
 * @param to - What the other window is called
 * @returns A promise that settles once the other window was answered
 */
async function handOver(id: string, to: string): Promise<void> {
  if (!isHeld(id)) {
    return;
  }

  if (id === useProjectStore.getState().id && useProjectStore.getState().away === null) {
    leaveField();
    await keepEveryChange();

    if (hasOnlyHere()) {
      tellWindows({ kind: EWindowMessage.ANSWER, project: id, to, isKept: false });

      return;
    }

    giveUp(id);
  }

  tellWindows({ kind: EWindowMessage.ANSWER, project: id, to, isKept: true });
}

/**
 * @description
 * Go on with the project this window shows, now that it is the one that has it: as it is here when no other window
 * changed it since, with its history and the file it was last saved to, and as the browser keeps it otherwise. A project that is gone gives way to a new one, and that is said.
 *
 * @returns A promise that settles once the window edits a project again, or could not read this one
 */
async function goOn(): Promise<void> {
  const { id, file, resume, attach } = useProjectStore.getState();
  const name = readName();
  const [error, record] = await readProjectRecord(id);
  const [, tie] = await readTie(id);

  if (error === null && record === null) {
    startProject();
    notify(`${name} is no longer in this browser. It was deleted in another window.`, { tone: EToastTone.ERROR });
  }
  else if (left !== null && left.id === id && left.updatedAt === record?.updatedAt) {
    resume(left.mark);

    // The other window may have saved it to a file, which is no change of the project.
    if (tie !== null && tie.text !== file?.text) {
      attach(toProjectFile(tie));
    }
  }
  else {
    await showKept(id, name);
  }
}

/**
 * @description
 * Take the project this window shows back from the one that has it, as the user asked, and go on with it
 *
 * @returns A promise that settles once this window edits it, or the other window keeps it
 */
export async function goOnHere(): Promise<void> {
  const { id, away } = useProjectStore.getState();

  if (away !== null && await takeProject(id, readName())) {
    await goOn();
  }
}

/**
 * @description
 * Save what only this window has of the project to a file, after which nothing of it is at stake here
 *
 * @returns A promise that settles once the file is saved, or the user gave up
 */
export async function saveLeftover(): Promise<void> {
  if (await saveProjectFile()) {
    useProjectStore.getState().leave(EAway.TAKEN);
  }
}

/**
 * @description
 * Go on by itself with the project this window shows when the window that had it let go of it. It is looked for as the user
 * comes to this window, and not before: a window that is only reloaded has its project back.
 * Changes only this window has are not left behind that way.
 *
 * @returns A promise that settles once this window edits the project, or another still has it
 */
async function lookAgain(): Promise<void> {
  const { id, away } = useProjectStore.getState();

  // A window that was closed just now brings the user here before the browser has its project back.
  if ((away === EAway.ELSEWHERE || away === EAway.TAKEN) && await holdProject(id, { wait: HOLD_WAIT }) && useProjectStore.getState().away !== null) {
    await goOn();
  }
}

/**
 * @description
 * Live beside the other windows of the editor, with no component in between:
 *
 * - One that asks for the project of this window is given it, once everything is kept.
 * - One that took it all the same, as this window was asleep, is left it.
 * - The list of projects is the same in all of them: each tells the others what it keeps and what it deletes.
 *   What is said of the project this window edits is not taken: this one is the one that knows.
 * - Game files that were read or forgotten in one are read again, or forgotten, in the others.
 * - The settings and the notices that were sent away are the same in all of them, as they change in any.
 *
 * @returns Stops all of it
 */
export function watchWindows(): () => void {
  // What is taken from another window is not told back to it.
  let isTaking = false;

  /**
   * @description
   * Do something to the list of projects because another window said so
   *
   * @param change - What to do
   */
  const take = (change: () => void): void => {
    isTaking = true;
    change();
    isTaking = false;
  };

  /**
   * @description
   * Look for the project again when the user comes to this window
   */
  const onFocus = (): void => {
    if (document.visibilityState === "visible") {
      void lookAgain();
    }
  };

  const stops = [
    listenToWindows((note) => {
      const { id, away, keep, forget } = useProjectStore.getState();

      switch (note.kind) {
        case EWindowMessage.ASK:
          void handOver(note.project, note.from);
          break;

        case EWindowMessage.KEPT:
          if (note.summary.id !== id || away !== null) {
            take(() => keep(note.summary, null));
          }

          break;

        case EWindowMessage.GONE:
          if (note.project !== id || away !== null) {
            take(() => forget(note.project));
          }

          break;

        case EWindowMessage.GAME:
          void followGame();
          break;

        default:
          break;
      }
    }),
    watchLosses(giveUp),
    useProjectStore.subscribe(({ projects }, { projects: before }) => {
      if (isTaking || projects === before) {
        return;
      }

      const ids = new Set(projects.map(project => project.id));

      projects.filter(project => !before.includes(project)).forEach(summary => tellWindows({ kind: EWindowMessage.KEPT, summary }));
      before.filter(project => !ids.has(project.id)).forEach(project => tellWindows({ kind: EWindowMessage.GONE, project: project.id }));
    }),
  ];

  /**
   * @description
   * Take what another window kept where the browser keeps things at once, which it tells the others of
   *
   * @param event - What changed there
   */
  const onStorage = (event: StorageEvent): void => {
    if (event.key === SETTINGS_STORAGE_KEY) {
      useSettingsStore.getState().follow();
    }
    else if (event.key === NOTICES_STORAGE_KEY) {
      useNoticeStore.getState().follow();
    }
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onFocus);

  return () => {
    stops.forEach(stop => stop());
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", onFocus);
    document.removeEventListener("visibilitychange", onFocus);
  };
}
