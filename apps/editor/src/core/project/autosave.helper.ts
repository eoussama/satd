import type { TNullable } from "@eoussama/core";
import type { IPrefabMark } from "@satd/prefab";

import type { TSaveStatus } from "../enums/save-status.enum.ts";
import type { TStorageFailure } from "../enums/storage-failure.enum.ts";
import type { StorageError } from "../errors/storage.error.ts";
import type { IProjectMark } from "../types/project.type.ts";
import type { IProjectSummary } from "../types/storage.type.ts";

import { wait as pause } from "@eoussama/core";
import { useCustomStore } from "../../state/custom.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { subscribeToSettledDocument } from "../../state/stores.helper.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readUnkeptMark, settlePicture } from "../background/picture.helper.ts";
import { releaseField, takeTyped } from "../command-menu/field.helper.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { AUTOSAVE_DELAY, TEXT_WAIT } from "../consts/project.const.ts";
import { PENDING_STORAGE_PREFIX } from "../consts/storage.const.ts";
import { EAway } from "../enums/away.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { settleKeptText } from "../sheet/engine.helper.ts";
import { stopDatabase } from "../storage/database.helper.ts";
import { deleteProject, toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { removeStorage, writeStorage } from "../storage/storage.helper.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { changeKeeping, findWork, listLoaded, noteKept } from "../tabs/work.helper.ts";
import { tellWindows } from "../window/channel.helper.ts";
import { announceFailure, quietFailure, withdrawFailure } from "./failure.helper.ts";
import { isSameContent, isSameMark, readProjectMark } from "./mark.helper.ts";
import { hasOnlyShown, putShownBack } from "./shown.helper.ts";
import { isFileBehind, isFileUnsettled, isProjectKept, snapshotProject } from "./snapshot.helper.ts";



/*
 * How the projects are kept in the browser as they are edited.
 *
 * The one that is on is kept a moment after each change of it. One that is left for another with something to keep is kept as if it were still on:
 * the wait goes on for it, and it is written from what its tab has of it. So going to another tab waits for nothing.
 * Every function here is told which project it is about by its id, and is about the one that is on unless it is.
 */

/**
 * @description
 * The wait that ends in the project that is on being kept, while one is under way
 */
let timer: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * Whether the wait under way is only for the camera to rest: nothing was edited since the project was kept.
 * Such a wait starts over each time the camera moves, where one that ends in an edit being kept never does.
 */
let resting = false;

/**
 * @description
 * The waits that end in projects being kept whose tabs are not on, by the ids of the projects
 */
const others = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * @description
 * The writings asked for so far, one after the other: the browser is never asked to keep a project
 * while it is still keeping it, so what it keeps last is what was asked last
 */
let writings: Promise<void> = Promise.resolve();

/**
 * @description
 * How long after a change the project is kept, in milliseconds, as whoever started the watching had it
 */
let wait = AUTOSAVE_DELAY;

/**
 * @description
 * The ids of the projects that were put aside as the window was left, until the database has them
 */
const aside = new Set<string>();

/**
 * @description
 * Tell which project is on
 *
 * @returns Its id
 */
function readOn(): string {
  return useProjectStore.getState().id;
}

/**
 * @description
 * Check if a project that is open has something the browser does not keep.
 * A project the browser keeps has, as soon as anything of it differs from what was kept, where it is looked at from included.
 * One that was never kept has only once something else than that differs: a new project that was only panned across
 * is not worth a place among the projects. While a project is being opened nothing is compared, and nothing is to keep.
 * One that was not read since the window opened is as it was kept.
 *
 * @param id - The id of the project
 * @returns True if there is something to keep, false otherwise
 */
export function hasUnkeptChanges(id: string = readOn()): boolean {
  const work = findWork(id);

  if (work === null || work.project.kept === null) {
    return false;
  }

  return isProjectKept(id) ? !isSameMark(readProjectMark(work), work.project.kept) : !isSameContent(readProjectMark(work), work.project.kept);
}

/**
 * @description
 * Check if a project that is open was edited since the browser last kept it: something of it differs
 * apart from where it is looked at from. It is what there is to lose, and what is said to be saving.
 *
 * @param id - The id of the project
 * @returns True if an edit is yet to be kept, false otherwise
 */
export function hasUnkeptEdits(id: string = readOn()): boolean {
  const work = findWork(id);

  return work !== null && work.project.kept !== null && !isSameContent(readProjectMark(work), work.project.kept);
}

/**
 * @description
 * Check if this window has changes to a project that are nowhere else: the browser did not keep them, and no file has them.
 * They are gone with the tab of the project. A window has them still when another one went on with the project without them.
 *
 * @param id - The id of the project
 * @returns True if it has, false otherwise
 */
export function hasOnlyHere(id: string = readOn()): boolean {
  const work = findWork(id);

  if (work === null) {
    return false;
  }

  const { away, file } = work.project;

  return (away === null ? hasUnkeptEdits(id) : away === EAway.UNKEPT) && (file === null || isFileBehind(work));
}

/**
 * @description
 * Tell when the browser last kept a project, as far as this window knows: when it last read or wrote it.
 * A version the browser keeps later than that is another window's.
 *
 * @param id - The id of the project
 * @returns The time it was kept, in milliseconds since the first of January 1970, or 0 for a project this window never knew the browser to keep
 */
export function readKeptTime(id: string): number {
  return useProjectStore.getState().projects.find(project => project.id === id)?.updatedAt ?? 0;
}

/**
 * @description
 * Give up on the wait that is under way, if there is one
 */
function stopWaiting(): void {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }

  resting = false;
}

/**
 * @description
 * Start the wait that ends in the project being kept
 *
 * @param rest - Whether it only waits for the camera to rest
 */
function startWaiting(rest: boolean): void {
  resting = rest;

  timer = setTimeout(() => {
    // What only shows is put back before long, and the project is kept then.
    if (hasOnlyShown()) {
      startWaiting(rest);

      return;
    }

    timer = null;
    resting = false;
    void keepProject();
  }, wait);
}

/**
 * @description
 * Say whether the browser keeps a project that is open as it is now, wherever that is told
 *
 * @param id - The id of the project
 * @param status - Whether it does
 * @param failure - Why it does not, nothing unless given
 */
function report(id: string, status: TSaveStatus, failure: TNullable<TStorageFailure> = null): void {
  if (id === readOn()) {
    useProjectStore.getState().report(status, failure);
  }
  else {
    changeKeeping(id, { status, failure });
  }
}

/**
 * @description
 * Have the text the project is kept with say its document, a slice at a time. The project may be left for another meanwhile:
 * the text is then brought to the document from what the tab has of it.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the text can be read at once, or the wait for it was too long
 */
async function settleText(id: string): Promise<void> {
  if (id === readOn()) {
    await Promise.race([settleKeptText(), pause(TEXT_WAIT)]);
  }

  if (id !== readOn()) {
    await settleKeptText(findWork(id));
  }
}

/**
 * @description
 * Keep a project in the browser as it is now, if it has something the browser does not keep, and say how it went.
 * The time it is listed as edited at is now, unless nothing but where it is looked at from changed:
 * looking at a project is not editing it.
 * It is not written over a version the browser kept later than this window knows of, which another window made:
 * that is said, and what this window has stays in it.
 * Nothing that only shows is written: whoever has the project kept right now, as another window that takes it over, has that put back.
 * The text of the user's is brought to the document first, with the canvas free meanwhile. The window may be hidden or left before that is over:
 * what is put aside then has all of it written at once, and this goes on right after.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the browser has kept the project, or has failed to
 */
async function write(id: string): Promise<void> {
  if (id === readOn()) {
    putShownBack();
  }

  if (!hasUnkeptChanges(id)) {
    return;
  }

  await settleText(id);
  // The picture is there before the project that is laid over it: without one it would be let go of.
  await settlePicture(id);

  // A value may have begun to show meanwhile, and what there was to write may have been taken back.
  if (id === readOn()) {
    putShownBack();
  }

  const work = findWork(id);

  if (work === null || !hasUnkeptChanges(id)) {
    return;
  }

  const { projects } = useProjectStore.getState();
  const mark = readProjectMark(work);
  const listed = projects.find(project => project.id === id);
  const edited = listed === undefined || hasUnkeptEdits(id);
  const project = snapshotProject(id === readOn() ? null : work);
  const [error, summary] = await writeProject(id, project, edited ? Date.now() : listed.updatedAt, readKeptTime(id));

  if (error !== null) {
    report(id, ESaveStatus.FAILED, error.failure);

    if (hasUnkeptEdits(id)) {
      announceFailure(error.failure, true, id);
    }

    return;
  }

  settleKept(summary, mark, project.editor.prefab);

  // What was put aside as the window was left is in the database now, and need not wait for the editor to open again.
  if (aside.delete(id)) {
    removeStorage(`${PENDING_STORAGE_PREFIX}${id}`);
  }

  if (id === readOn()) {
    follow();
  }
}

/**
 * @description
 * Keep a project in the browser now, without waiting, after whatever is being kept already
 *
 * @param id - The id of the project
 * @returns A promise that settles once the browser has kept the project as it is now, or has failed to
 */
export async function keepProject(id: string = readOn()): Promise<void> {
  if (id === readOn()) {
    stopWaiting();
  }

  clearTimeout(others.get(id));
  others.delete(id);

  writings = writings.then(async () => write(id));

  return writings;
}

/**
 * @description
 * Do something with what the browser keeps after whatever is being kept already, and have what is asked for from then on wait for it
 *
 * @param act - What is done
 * @returns A promise that settles with what that gives
 */
export async function inTurn<T>(act: () => Promise<T>): Promise<T> {
  const done = writings.then(act);

  writings = done.then(() => {}, () => {});

  return done;
}

/**
 * @description
 * Take a project out of the browser and out of the list, both before anything else is kept: whoever finds it gone finds it listed no longer,
 * and does not take it for one that was cleared. What a window put aside of it as it was left goes too, which the next one would move back,
 * though the browser never came to keep the project. The other windows are told, and are of nothing else that goes off the list.
 *
 * @param id - The id of the project
 * @returns A promise that settles with nothing once it is gone, or with the error that says why it is not
 */
export async function deleteInTurn(id: string): Promise<TNullable<StorageError>> {
  return inTurn(async () => {
    const [error] = await deleteProject(id);

    // One the browser does not keep is gone all the same where it does not answer.
    if (error !== null && isProjectKept(id)) {
      return error;
    }

    useProjectStore.getState().forget(id);
    tellWindows({ kind: EWindowMessage.GONE, project: id });
    aside.delete(id);
    removeStorage(`${PENDING_STORAGE_PREFIX}${id}`);

    return null;
  });
}

/**
 * @description
 * Take note that the browser has a project as it was at a moment, and say so, unless it was changed since
 *
 * @param summary - What the lists show of the project as it was kept
 * @param mark - What the project held when it was kept
 * @param prefab - What was kept of the prefab the project is, nothing unless given
 */
export function settleKept(summary: IProjectSummary, mark: IProjectMark, prefab?: IPrefabMark): void {
  const { id } = summary;

  noteKept(summary, mark, prefab);
  withdrawFailure(id);
  report(id, hasUnkeptEdits(id) ? ESaveStatus.SAVING : ESaveStatus.SAVED);
}

/**
 * @description
 * Keep every project that is open in the browser now, as when it may be the last this window gets to do
 *
 * @returns A promise that settles once the browser has kept them all, or has failed to
 */
export async function keepProjects(): Promise<void> {
  await Promise.all(listLoaded().map(keepProject));
}

/**
 * @description
 * Try again to keep the projects the browser could not keep, once it may, and the pictures of those it kept without
 */
export function retryKeeping(): void {
  listLoaded().filter(id => findWork(id)?.project.status === ESaveStatus.FAILED).forEach(id => void keepProject(id));
  listLoaded().filter(isProjectKept).forEach(id => void inTurn(async () => settlePicture(id)));
}

/**
 * @description
 * Keep a project in the browser now, and again for as long as it was changed while it was being kept.
 * What is not kept after that is what the browser did not take, and nothing that only came too late for it.
 * It is what is done before the tab of a project is closed, so that nothing of it is lost.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the browser has kept every change, or has failed to
 */
export async function keepEveryChange(id: string = readOn()): Promise<void> {
  do {
    await keepProject(id);
  } while (hasUnkeptEdits(id) && findWork(id)?.project.status !== ESaveStatus.FAILED);
}

/**
 * @description
 * What is typed in, and has what was typed only once it is left
 */
const FIELD = "input, textarea, [contenteditable='true']";

/**
 * @description
 * Take what is being typed in a field as typed, the way leaving the field does: the project has it only then.
 * So it is with a field that waits under the command menu. Anything else that has the focus keeps it.
 */
export function leaveField(): void {
  const field = document.activeElement;

  if (field instanceof HTMLElement && field.matches(FIELD)) {
    field.blur();

    // Safari takes the focus from nothing on a page it is putting away for the back button. The field is told that it is left all the same.
    if (document.activeElement === field) {
      field.dispatchEvent(new FocusEvent("blur"));
      field.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    }
  }

  releaseField();
}

/**
 * @description
 * Put each project that is open aside as the window is left, if it has something the database does not keep: it is written at once
 * where the browser keeps what it is given at once, since the database answers later and the window may be gone by then.
 * The editor moves it to the database when it next opens, unless another window kept the project later than this one knew:
 * it is put aside with when this window last knew the browser to keep it.
 * A project too large for that place is only not put aside.
 *
 * @returns True if nothing is left that is only in this window, false otherwise
 */
function putAside(): boolean {
  let isAll = true;

  for (const id of listLoaded().filter(hasUnkeptChanges)) {
    const project = snapshotProject(id === readOn() ? null : findWork(id));
    const picture = readUnkeptMark(id);

    if (writeStorage(`${PENDING_STORAGE_PREFIX}${id}`, { record: toProjectRecord(id, project, Date.now()), since: readKeptTime(id), ...picture === null ? null : { picture } })) {
      aside.add(id);
    }
    else {
      isAll = false;
    }
  }

  return isAll;
}

/**
 * @description
 * Have the projects kept in a moment that were left for another with something the browser does not keep.
 * One it failed to keep is tried again when there is a reason to, and not each time something else of the tabs changes.
 */
function followTabs(): void {
  for (const id of listLoaded()) {
    const project = id === readOn() ? undefined : findWork(id)?.project;

    if (project !== undefined && !others.has(id) && project.status !== ESaveStatus.FAILED && hasUnkeptChanges(id)) {
      // The copies of a prefab are there to be seen as soon as it is left.
      others.set(id, setTimeout(() => void keepProject(id), project.prefab === null ? wait : 0));
    }
  }
}

/**
 * @description
 * Look at the project after a change, and have what the browser does not keep of it kept.
 *
 * - With nothing to keep, say that it is kept, which takes back a change that was undone before it was kept.
 * - After an edit, say that it is being kept and have it kept in a moment, unless that is under way already.
 *   The picture a new project began with is kept at once: it is too large to be put aside should the window be left before that moment is over.
 *   A project the browser failed to keep goes on saying so while it is tried again: until it is kept, it is not safe.
 * - When only where it is looked at from changed, say nothing, and have it kept once the camera has rested for a moment.
 *   Looking around is not editing, and a project written again at every moment of a pan is frames the canvas does not get.
 * - While values only show, do nothing: everything is put back before long, which is a change of its own.
 */
function follow(): void {
  const { status, report } = useProjectStore.getState();

  if (hasOnlyShown()) {
    return;
  }

  if (!hasUnkeptChanges()) {
    if (status === ESaveStatus.SAVING) {
      report(ESaveStatus.SAVED);
    }

    return;
  }

  if (hasUnkeptEdits()) {
    if (status !== ESaveStatus.FAILED) {
      report(ESaveStatus.SAVING);
    }

    // An edit does not wait for the camera to rest.
    if (timer === null || resting) {
      stopWaiting();
      startWaiting(false);

      const id = readOn();

      if (readUnkeptMark(id) !== null) {
        void inTurn(async () => settlePicture(id));
      }
    }

    return;
  }

  if (status === ESaveStatus.SAVING) {
    report(ESaveStatus.SAVED);
  }

  if (timer === null || resting) {
    stopWaiting();
    startWaiting(true);
  }
}

/**
 * @description
 * Check if closing the window now would lose something: a project that is open could not be kept in the browser, was edited since
 * and has no file that has it as it is, or its file is behind, which the user has not said yes to, and the settings have the editor ask before leaving it.
 * So it is when another window went on with the project before the last changes made here could be kept.
 * Where it is looked at from is nothing to lose.
 *
 * @returns True if the user is to be asked before the window closes, false otherwise
 */
export function isLeavingUnsafe(): boolean {
  const { confirmations } = useSettingsStore.getState().settings.editor;

  return listLoaded().some((id) => {
    const work = findWork(id);

    if (work === null || work.project.away !== null) {
      return hasOnlyHere(id);
    }

    return (work.project.status === ESaveStatus.FAILED && hasOnlyHere(id)) || (confirmations[EConfirmation.LEAVE_FILE] && isFileUnsettled(work));
  });
}

/**
 * @description
 * Keep the project in the browser as it is edited, with no component in between.
 * A moment after an edit the project is written, with every change made meanwhile, and the project store is told how it went.
 * Where it is looked at from is written once the camera has rested for as long, and what a drag on the canvas does once it ends.
 * It is written at once when the window is hidden or left, which is the last a page hears before it may be gone,
 * and put aside where the browser keeps it at once, in case the window is gone before the database has answered.
 * A page that is put away for the back button has only that: it is stopped before the database could answer.
 * So are the others that are open, and one that is left for another goes on being kept from its tab.
 * And the browser is asked to hold the window when closing it would lose something.
 *
 * @param delay - How long after a change the project is kept, in milliseconds
 * @returns Stops the watching, and gives up on a writing that was waiting
 */
export function watchProject(delay: number = AUTOSAVE_DELAY): () => void {
  wait = delay;

  /**
   * @description
   * Put the project aside and keep it at once when the page is hidden, with what was still being typed, in a field that can be typed on in after that.
   * A page that is closed is hidden a moment before it is left, and Firefox can stop it in the middle of what it does then.
   */
  const onHide = (): void => {
    if (document.visibilityState === "hidden") {
      takeTyped();
      PALETTES_PART.get()?.settlePaletteDrag();
      putAside();
      keepTabs();
      void keepProjects();
    }
  };

  /**
   * @description
   * Put the project aside and keep it at once when the page is left, with what was still being typed
   *
   * @param event - The page being left, which tells whether it may be put away for the back button
   */
  const onLeave = (event: PageTransitionEvent): void => {
    leaveField();
    PALETTES_PART.get()?.settlePaletteDrag();

    const isAside = putAside();

    keepTabs();

    if (event.persisted && isAside) {
      stopDatabase();
    }
    else {
      void keepProjects();
    }
  };

  /**
   * @description
   * Have the browser ask before the window closes, when closing it would lose something
   *
   * @param event - The window about to close
   */
  const onClose = (event: BeforeUnloadEvent): void => {
    if (isLeavingUnsafe()) {
      event.preventDefault();
    }
  };

  const unsubscribes = [
    subscribeToSettledDocument(follow),
    useCustomStore.subscribe(follow),
    useViewStore.subscribe(follow),
    useExportStore.subscribe(follow),
    useTabsStore.subscribe((state, previous) => state.tabs !== previous.tabs && followTabs()),
    useProjectStore.subscribe((state, previous) => {
      // What was waited for is of the project that was on.
      if (state.id !== previous.id) {
        stopWaiting();
      }

      if (state.kept !== previous.kept) {
        follow();
      }

      if (state.file !== previous.file && state.file !== null && !isFileBehind()) {
        quietFailure();
      }
    }),
  ];

  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onLeave);
  window.addEventListener("beforeunload", onClose);
  follow();

  return () => {
    unsubscribes.forEach(unsubscribe => unsubscribe());
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", onLeave);
    window.removeEventListener("beforeunload", onClose);
    stopWaiting();
    others.forEach(clearTimeout);
    others.clear();
  };
}
