import type { IClosedTab } from "../types/tab.type.ts";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { hasOnlyHere, keepEveryChange, readKeptTime } from "../project/autosave.helper.ts";
import { withdrawFailure } from "../project/failure.helper.ts";
import { saveProjectFile, settleFile } from "../project/file.helper.ts";
import { isSameContent, readProjectMark } from "../project/mark.helper.ts";
import { showKept, startProject } from "../project/session.helper.ts";
import { isProjectKept } from "../project/snapshot.helper.ts";
import { readProjectRecord } from "../storage/projects.helper.ts";
import { keepFitted } from "../view/fitted.helper.ts";
import { claimProject } from "../window/claim.helper.ts";
import { releaseProject } from "../window/hold.helper.ts";
import { goToTab, showWork } from "./going.helper.ts";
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
    title: `Save ${findWork(id)?.document.history.present.state.name} to a file first?`,
    message: "This browser could not keep your last changes to it, and no file has them. They are lost once you close it.",
    confirm: "Save to a file",
    destructive: false,
    alternative: "Close without them",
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
  keepFitted();

  // The project that shows in the place of the one that was on is told by itself.
  if (!isOn) {
    useAnnounceStore.getState().say(`${name} closed`);
  }

  return true;
}

/**
 * @description
 * Check if there is something to close: any tab while there are several, and the only one once something was done in it.
 * Closing an empty project nobody touched would leave another one.
 *
 * @returns True if there is, false otherwise
 */
export function canCloseTab(): boolean {
  return useTabsStore.getState().tabs.length > 1 || !isUntouched();
}

/**
 * @description
 * Close the tab of a project. The browser keeps the project, and what it cannot keep is asked about first, as is a file that is behind
 * when the settings have the editor ask. The tab can be opened again in its place. Closing the only one leaves a new, empty project.
 *
 * @param id - The id of the project, which is the one that is on unless given
 * @returns A promise that settles with whether the tab is closed
 */
export async function closeTab(id: string = useProjectStore.getState().id): Promise<boolean> {
  if (closing.has(id) || !canCloseTab()) {
    return false;
  }

  closing.add(id);

  const isClosed = await settleProject(id) && await takeTabOut(id, true);

  closing.delete(id);

  return isClosed;
}

/**
 * @description
 * Close every tab but the one that is on, one after the other, until one of them is to stay
 *
 * @returns A promise that settles once they are closed, or one of them stays
 */
export async function closeOtherTabs(): Promise<void> {
  const { id } = useProjectStore.getState();

  for (const tab of useTabsStore.getState().tabs.filter(other => other.id !== id)) {
    if (!await closeTab(tab.id)) {
      return;
    }
  }
}

/**
 * @description
 * Open a tab again that was closed: as it was, with its history, while the browser keeps the project as it was closed,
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

  if (work !== null && (error !== null || (record?.updatedAt ?? 0) === keptAt)) {
    showWork(id, work, index);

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
