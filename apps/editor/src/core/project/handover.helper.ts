import type { IProjectMark } from "../types/project.type.ts";
import type { ITab } from "../types/tab.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useNoticeStore } from "../../state/notice.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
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
import { hasProject, readProjectRecord } from "../storage/projects.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { takeTabOut } from "../tabs/closing.helper.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { readName } from "../tabs/show.helper.ts";
import { changeKeeping, findWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { listenToWindows, tellWindows } from "../window/channel.helper.ts";
import { takeProject } from "../window/claim.helper.ts";
import { holdProject, isHeld, releaseProject, watchLosses } from "../window/hold.helper.ts";
import { hasOnlyHere, keepEveryChange, leaveField } from "./autosave.helper.ts";
import { saveProjectFile } from "./file.helper.ts";
import { lookAtStorage } from "./loss.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { showKept } from "./session.helper.ts";
import { putShownBack } from "./shown.helper.ts";
import { isProjectKept } from "./snapshot.helper.ts";
import { toProjectFile } from "./tie.helper.ts";



/**
 * @description
 * What this window had of the project another one took over
 */
interface ILeft {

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

/**
 * @description
 * What this window had of each project another one took over, by the id of the project
 */
const left = new Map<string, ILeft>();

/**
 * @description
 * Close whatever is open over the project that is on, as it is left to another window
 */
function closeAll(): void {
  const { closeSettings, closeCustoms, closeDialog, closeMenu, answer } = useDialogStore.getState();

  answer(EAnswer.CANCEL);
  closeMenu();
  closeSettings();
  closeCustoms();
  closeDialog();
}

/**
 * @description
 * Leave a project that is open here to another window that goes on with it. It stays on its tab, which says where it is, and so does
 * what lies over it while it is on. What was open over it is closed.
 *
 * @param id - The id of the project
 */
function giveUp(id: string): void {
  const { id: on, projects } = useProjectStore.getState();

  if (id === on) {
    putShownBack();
  }

  const work = findWork(id);

  if (work === null) {
    useTabsStore.getState().change(id, { isAway: true });

    return;
  }

  if (work.project.away !== null) {
    return;
  }

  const isUnkept = hasOnlyHere(id);

  left.delete(id);

  if (!isUnkept) {
    left.set(id, { mark: readProjectMark(work), updatedAt: projects.find(project => project.id === id)?.updatedAt ?? 0 });
  }

  if (id === on) {
    closeAll();
  }

  // The status bar goes on saying what is only here, under the question what to do about it.
  changeKeeping(id, { away: isUnkept ? EAway.UNKEPT : EAway.TAKEN, kept: null, ...isUnkept && { status: ESaveStatus.FAILED, failure: EStorageFailure.ELSEWHERE } });
  keepTabs();
}

/**
 * @description
 * Answer a window that is about to take a project of this one over. What is being typed in a field is taken as typed,
 * and everything the browser has yet to keep is kept first, all of it where the browser cleared it. When that fails the project stays here.
 *
 * @param id - The id of the project
 * @param to - What the other window is called
 * @returns A promise that settles once the other window was answered
 */
async function handOver(id: string, to: string): Promise<void> {
  if (!isHeld(id)) {
    return;
  }

  if (useTabsStore.getState().tabs.some(tab => tab.id === id)) {
    if (id === useProjectStore.getState().id) {
      leaveField();
    }

    await keepEveryChange(id);

    const [, isThere] = await hasProject(id);

    // One the browser cleared is kept again as this window is come back to, which is too late for the other.
    if (isThere === false && isProjectKept(id)) {
      await lookAtStorage();
    }

    if (hasOnlyHere(id)) {
      tellWindows({ kind: EWindowMessage.ANSWER, project: id, to, isKept: false });

      return;
    }

    giveUp(id);
  }

  tellWindows({ kind: EWindowMessage.ANSWER, project: id, to, isKept: true });
}

/**
 * @description
 * Go on with a project that is open here, now that this window is the one that has it: as it is here when no other window
 * changed it since, with its history and the file it was last saved to, and as the browser keeps it otherwise.
 * One whose tab is not on is then read anew as it is gone to. A project that is gone goes with its tab, and that is said,
 * unless the browser cleared it: it is kept again as it is here.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the window edits the project again, or could not read it
 */
async function goOn(id: string): Promise<void> {
  const [error, record] = await readProjectRecord(id);
  const [, tie] = await readTie(id);
  const work = findWork(id);
  const { mark, updatedAt } = left.get(id) ?? { mark: null, updatedAt: null };
  const isOn = id === useProjectStore.getState().id;

  if (work === null) {
    useTabsStore.getState().change(id, { isAway: false });
  }
  else if (error === null && record === null && isProjectKept(id)) {
    // Nobody deleted one that is still listed: the browser cleared it, and this window has it.
    changeKeeping(id, { away: null, kept: readProjectMark(work) });
    await lookAtStorage();
  }
  else if (error === null && record === null) {
    const { name } = work.document.history.present.state;

    changeKeeping(id, { away: null, kept: null, file: null });
    await takeTabOut(id, false);
    notify(`${name} is no longer in this browser. It was deleted in another window.`, { tone: EToastTone.ERROR });
  }
  else if (mark !== null && updatedAt === record?.updatedAt) {
    // The other window may have saved it to a file, which is no change of the project.
    changeKeeping(id, { away: null, kept: mark, ...tie !== null && tie.text !== work.project.file?.text && { file: toProjectFile(tie, work) } });
  }
  else if (isOn) {
    await showKept(id, work.document.history.present.state.name);
  }
  else {
    useTabsStore.getState().change(id, { work: null, isAway: false });
  }

  left.delete(id);
  keepTabs();
}

/**
 * @description
 * Take the project that is on back from the window that has it, as the user asked, and go on with it
 *
 * @returns A promise that settles once this window edits it, or the other window keeps it
 */
export async function goOnHere(): Promise<void> {
  const { id, away } = useProjectStore.getState();

  if (away !== null && await takeProject(id, readName())) {
    await goOn(id);
  }
}

/**
 * @description
 * Save what only this window has of the project that is on to a file, after which nothing of it is at stake here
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
 * Check if a project that is open here is another window's, and nothing of it is only here
 *
 * @param tab - The tab of the project
 * @returns True if it is, false otherwise
 */
function isLeft(tab: ITab): boolean {
  const away = findWork(tab.id)?.project.away ?? null;

  return tab.isAway || away === EAway.ELSEWHERE || away === EAway.TAKEN;
}

/**
 * @description
 * Go on by itself with the projects that are open here when the windows that had them let go of them. They are looked for as the user
 * comes to this window, or to the tab of one, and not before: a window that is only reloaded has its projects back.
 * Changes only this window has are not left behind that way.
 *
 * @returns A promise that settles once each was looked for
 */
async function lookAgain(): Promise<void> {
  await Promise.all(useTabsStore.getState().tabs.filter(isLeft).map(async ({ id }) => {
    // A window that was closed just now brings the user here before the browser has its project back.
    const isBack = await holdProject(id, { wait: HOLD_WAIT });
    const tab = useTabsStore.getState().tabs.find(candidate => candidate.id === id);

    if (isBack && tab === undefined) {
      // Its tab was closed while it was waited for.
      releaseProject(id);
    }
    else if (isBack && tab !== undefined && isLeft(tab)) {
      await goOn(id);
    }
  }));
}

/**
 * @description
 * Check if this window is the one that knows a project best: it is open here, and no other window has it
 *
 * @param id - The id of the project
 * @returns True if it is, false otherwise
 */
function isOurs(id: string): boolean {
  const { tabs } = useTabsStore.getState();
  const tab = tabs.find(candidate => candidate.id === id);

  return tab !== undefined && !isLeft(tab) && findWork(id)?.project.away !== EAway.UNKEPT;
}

/**
 * @description
 * Live beside the other windows of the editor, with no component in between:
 *
 * - One that asks for a project that is open here is given it, once everything of it is kept.
 * - One that took it all the same, as this window was asleep, is left it.
 * - The list of projects is the same in all of them: each tells the others what it keeps and what it deletes.
 *   What is said of a project this window edits is not taken: this one is the one that knows.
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
   * Look for the projects again that other windows have, when the user comes to this window
   */
  const onFocus = (): void => {
    if (document.visibilityState === "visible") {
      void lookAgain();
    }
  };

  const stops = [
    listenToWindows((note) => {
      const { keep, forget } = useProjectStore.getState();

      switch (note.kind) {
        case EWindowMessage.ASK:
          void handOver(note.project, note.from);
          break;

        case EWindowMessage.KEPT:
          if (!isOurs(note.summary.id)) {
            take(() => keep(note.summary, null));
          }

          break;

        case EWindowMessage.GONE:
          if (!isOurs(note.project)) {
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
    // One whose tab is gone to while the window that had it was closed is had back.
    useProjectStore.subscribe(({ id }, { id: before }) => id !== before && queueMicrotask(onFocus)),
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
