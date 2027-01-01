import type { IClosedTab } from "../types/tab.type.ts";

import { t } from "@satd/language";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { hasOnlyHere, keepEveryChange, readKeptTime } from "../project/autosave.helper.ts";
import { withdrawFailure } from "../project/failure.helper.ts";
import { isFileAsked, saveProjectFile, settleFile } from "../project/file.helper.ts";
import { lookAtStorage } from "../project/loss.helper.ts";
import { isSameContent, readProjectMark } from "../project/mark.helper.ts";
import { showKept, startProject } from "../project/session.helper.ts";
import { isProjectKept } from "../project/snapshot.helper.ts";
import { readProjectRecord } from "../storage/projects.helper.ts";
import { claimProject } from "../window/claim.helper.ts";
import { releaseProject } from "../window/hold.helper.ts";
import { goToTab, showWork } from "./going.helper.ts";
import { isPinned } from "./pin.helper.ts";
import { keepTabs } from "./record.helper.ts";
import { endWork, isUntouched } from "./show.helper.ts";
import { findWork } from "./work.helper.ts";



/**
 * @description
 * The ids of the projects whose tabs are being closed, which takes as long as the browser takes to keep them, or the user to answer
 */
const closing = new Set<string>();

/**
 * @description
 * What settles once the tabs that were asked for to be opened again are
 */
let reopening: Promise<boolean> = Promise.resolve(false);

/**
 * @description
 * Get ready to let go of a project that is open: what the browser has yet to keep of it is kept,
 * and its file is settled, which the user may stop at. Changes the browser could not keep, and no file has, would be lost
 * with its tab: the user is asked to save them to a file first, whatever the settings say of asking.
 * One that was not read since the window opened has nothing to settle.
 *
 * @param id - The id of the project
 * @returns A promise that settles with whether the project can be let go of
 */
export async function settleProject(id: string): Promise<boolean> {
  if (id === useProjectStore.getState().id) {
    endWork();
  }

  await keepEveryChange(id);

  if (!hasOnlyHere(id)) {
    return settleFile(id);
  }

  const answer = await useDialogStore.getState().ask({
    title: t("tabs.saveNameToAFileFirst", { name: findWork(id)?.document.history.present.state.name ?? "" }),
    message: t("tabs.thisBrowserCouldNotKeepYourLast"),
    confirm: t("common.saveToAFile"),
    destructive: false,
    alternative: t("tabs.closeWithoutThem"),
  });

  return answer === EAnswer.CONFIRM ? saveProjectFile(false, id) : answer === EAnswer.ALTERNATIVE;
}

/**
 * @description
 * Show what is to show once the tab that is on is gone: the next one, or the one before the last, and a new project once there is no other.
 * One that cannot be read is passed over.
 *
 * @returns A promise that settles once another project shows
 */
async function goAside(): Promise<void> {
  const { id } = useProjectStore.getState();
  const { tabs } = useTabsStore.getState();
  const index = tabs.findIndex(tab => tab.id === id);

  for (const tab of [...tabs.slice(index + 1), ...tabs.slice(0, index).reverse()]) {
    // While one was read the user may have gone to another by themselves.
    if (await goToTab(tab.id) || useProjectStore.getState().id !== id) {
      return;
    }
  }

  startProject(undefined, index);
}

/**
 * @description
 * Take a tab out of the strip, and show another project first when it is on. Its project is free for other windows then.
 *
 * @param id - The id of the project
 * @param isKept - Whether the tab can be opened again
 * @returns A promise that settles with whether it is gone, which it is not when something was done meanwhile that is nowhere else
 */
export async function takeTabOut(id: string, isKept: boolean): Promise<boolean> {
  const isOn = id === useProjectStore.getState().id;
  const before = findWork(id);

  if (isOn) {
    await goAside();
  }

  // The project that took its place may have taken a while to be read, and the one that is closed was still on.
  await keepEveryChange(id);

  const { arrange, closed, go, going, shelve, tabs } = useTabsStore.getState();
  const index = tabs.findIndex(candidate => candidate.id === id);
  const tab = tabs[index];

  if (tab === undefined || id === useProjectStore.getState().id) {
    return false;
  }

  const { name, work } = tab;

  // What was asked about is what there was then. It stays with what was done since and the browser could not keep.
  if (before !== null && work !== null && hasOnlyHere(id) && !isSameContent(readProjectMark(before), readProjectMark(work))) {
    return false;
  }

  const others = closed.filter(other => other.id !== id);
  // What another window has gone on with is read anew. So is the picture, which can take more room than everything else.
  const kept = work === null || work.project.away !== null ? null : { ...work, picture: null };
  const isAnything = isProjectKept(id) || (kept !== null && kept.document.history.present.state.textdraws.length > 0);

  // One that is still being read to be gone to is not waited for anymore.
  if (going === id) {
    go(null);
  }

  arrange(tabs.filter(other => other !== tab));
  shelve(isKept && isAnything ? [...others, { id, name, index, work: kept, keptAt: readKeptTime(id) }] : others);
  withdrawFailure(id);
  releaseProject(id);
  keepTabs();

  // The project that shows in the place of the one that was on is told by itself.
  if (!isOn) {
    useAnnounceStore.getState().say(t("tabs.nameClosed", { name }));
  }

  return true;
}

/**
 * @description
 * Check if the tab of a project can be closed: any that is not pinned while there are several, and the only one once something was done in it.
 * Closing an empty project nobody touched would leave another one.
 *
 * @param id - The id of the project, which is the one that is on unless given
 * @returns True if it can, false otherwise
 */
export function canCloseTab(id: string = useProjectStore.getState().id): boolean {
  return !isPinned(id) && (useTabsStore.getState().tabs.length > 1 || !isUntouched());
}

/**
 * @description
 * Close the tab of a project. The browser keeps the project, and what it cannot keep is asked about first, as is a file that is behind
 * when the settings have the editor ask. The tab can be opened again in its place. Closing the only one leaves a new, empty project.
 * One that is pinned stays: it is unpinned first.
 *
 * @param id - The id of the project, which is the one that is on unless given
 * @returns A promise that settles with whether the tab is closed
 */
export async function closeTab(id: string = useProjectStore.getState().id): Promise<boolean> {
  if (closing.has(id) || !canCloseTab(id)) {
    return false;
  }

  closing.add(id);

  const isClosed = await settleProject(id) && await takeTabOut(id, true);

  closing.delete(id);

  return isClosed;
}

/**
 * @description
 * Close several tabs, one after the other, until one of them is to stay
 *
 * @param ids - The ids of their projects
 * @returns A promise that settles once they are closed, or one of them stays
 */
export async function closeTabs(ids: ReadonlyArray<string>): Promise<void> {
  for (const id of ids) {
    if (!await closeTab(id)) {
      return;
    }
  }
}

/**
 * @description
 * List the tabs beside the one that is on that can be closed, which the pinned ones cannot
 *
 * @param isMeant - Tells of a tab whether it is meant, by where it stands and where the one that is on does, each counted from 0
 * @returns The ids of their projects, from the first tab to the last
 */
export function listBeside(isMeant: (place: number, on: number) => boolean): ReadonlyArray<string> {
  const { tabs } = useTabsStore.getState();
  const on = tabs.findIndex(tab => tab.id === useProjectStore.getState().id);

  return tabs.filter((tab, place) => place !== on && !tab.isPinned && isMeant(place, on)).map(tab => tab.id);
}

/**
 * @description
 * Check if closing the tab of a project would ask something: about changes that are nowhere else, or about its file.
 * This is the rule closing goes by, which `settleProject` asks after.
 *
 * @param id - The id of the project
 * @returns True if it would, false when nothing is lost by it
 */
function isAskedAbout(id: string): boolean {
  return hasOnlyHere(id) || isFileAsked(id);
}

/**
 * @description
 * List the tabs that lose nothing by being closed, without those that are pinned. The one that is on comes last, so that no other is gone to in between.
 * What the browser is only about to keep counts as kept: it is before anything is closed.
 *
 * @returns The ids of their projects
 */
export function listSaved(): ReadonlyArray<string> {
  const { id: on } = useProjectStore.getState();
  const isBeingKept = (id: string): boolean => {
    const work = findWork(id);

    return work !== null && work.project.away === null && work.project.failure === null && !isFileAsked(id);
  };

  return useTabsStore.getState().tabs.filter(tab => canCloseTab(tab.id) && (!isAskedAbout(tab.id) || isBeingKept(tab.id))).map(tab => tab.id).toSorted((first, second) => Number(first === on) - Number(second === on));
}

/**
 * @description
 * Close every tab that loses nothing by it, and leave those that closing would ask about, and the pinned ones
 *
 * @returns A promise that settles once they are closed
 */
export async function closeSavedTabs(): Promise<void> {
  for (const id of listSaved()) {
    await keepEveryChange(id);

    if (!isAskedAbout(id)) {
      await closeTab(id);
    }
  }
}

/**
 * @description
 * Open a tab again that was closed: as it was, with its history, while the browser keeps the project as it was closed or has cleared it,
 * and as the browser keeps it otherwise. One another window has by now is asked about.
 *
 * @param tab - The tab
 * @param index - How many tabs are to stand before it, all of them unless given
 * @returns A promise that settles with whether the project shows
 */
export async function openClosed(tab: IClosedTab, index?: number): Promise<boolean> {
  const { id, keptAt, name, work } = tab;

  if (!await claimProject(id, name)) {
    return false;
  }

  const [error, record] = await readProjectRecord(id);
  // Nobody deleted one that is still listed: the browser cleared it, and this window has it.
  const isCleared = error === null && record === null && isProjectKept(id);

  if (work !== null && (error !== null || isCleared || (record?.updatedAt ?? 0) === keptAt)) {
    showWork(id, work, index);

    if (isCleared) {
      await lookAtStorage();
    }

    return true;
  }

  const isShown = await showKept(id, name, null, index);

  if (!isShown) {
    releaseProject(id);
  }

  return isShown;
}

/**
 * @description
 * Open the tab that was closed last again, in its place. One whose project is gone by now is said to be, and let go of.
 *
 * @returns A promise that settles with whether its project shows
 */
async function reopenLast(): Promise<boolean> {
  const { closed, shelve } = useTabsStore.getState();
  const tab = closed.at(-1);

  if (tab === undefined) {
    return false;
  }

  const isShown = await openClosed(tab, tab.index);

  if (!isShown && !useProjectStore.getState().projects.some(project => project.id === tab.id)) {
    shelve(useTabsStore.getState().closed.filter(other => other.id !== tab.id));
    keepTabs();
  }

  return isShown;
}

/**
 * @description
 * Open the tab that was closed last again, after those that were asked for before it: whoever asks twice in a row has two of them back,
 * however long the first takes to be read
 *
 * @returns A promise that settles with whether its project shows
 */
export async function reopenTab(): Promise<boolean> {
  reopening = reopening.then(reopenLast, reopenLast);

  return reopening;
}
