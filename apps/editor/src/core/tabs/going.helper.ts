import type { TNullable } from "@eoussama/core";
import type { ITab, ITabWork } from "../types/tab.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { loadPicture } from "../background/picture.helper.ts";
import { settleCustoms } from "../custom/custom.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { readKeptTime } from "../project/autosave.helper.ts";
import { readKept, showProject, startProject } from "../project/session.helper.ts";
import { isProjectKept } from "../project/snapshot.helper.ts";
import { keepFitted } from "../view/fitted.helper.ts";
import { holdProject, releaseProject } from "../window/hold.helper.ts";
import { keepTabs } from "./record.helper.ts";
import { showOnTab } from "./show.helper.ts";
import { giveWork } from "./work.helper.ts";



/**
 * @description
 * What settles with whether the project shows that is being read to be gone to, or null while none was
 */
let arriving: TNullable<Promise<boolean>> = null;

/**
 * @description
 * Show a project as the window has it, at once and with everything it had: its history, what is selected in it, its camera, its text
 *
 * @param id - The id of the project
 * @param work - What the window has of it
 * @param index - How many tabs are to stand before its own when it has none, all of them unless given
 */
export function showWork(id: string, work: ITabWork, index?: number): void {
  showOnTab(id, () => {
    giveWork(work);
    // The worker is handed the custom models before anyone hears of the document, which asks for previews of them.
    void settleCustoms();
  }, index);

  if (work.picture === null && work.view.background.kind === EBackground.PICTURE) {
    void loadPicture(id);
  }
}

/**
 * @description
 * Take a tab away whose project cannot be shown, which was said. The project stays where it is.
 *
 * @param id - The id of the project
 */
function dropTab(id: string): void {
  const { arrange, tabs } = useTabsStore.getState();

  arrange(tabs.filter(tab => tab.id !== id));
  releaseProject(id);
  keepTabs();
  keepFitted();
}

/**
 * @description
 * Go to a project that is open and was not read since the window opened. It is read from the browser now, with the one that is on staying on until it is there.
 * One another window has shows as it is kept, and is not edited here. When it cannot be read that is said, and its tab goes unless it may be read another time.
 *
 * @param tab - The tab of the project
 * @returns A promise that settles with whether the project shows, which it does not when the user went elsewhere meanwhile
 */
async function readTab(tab: ITab): Promise<boolean> {
  const { id, isNew, name } = tab;

  if (isNew && !isProjectKept(id)) {
    startProject(id);

    return true;
  }

  useTabsStore.getState().go(id);

  const isOurs = await holdProject(id);

  // Its tab may have been closed while it was asked for, and other windows can have it then.
  if (useTabsStore.getState().tabs.every(other => other.id !== id)) {
    releaseProject(id);

    return false;
  }

  const [error, kept] = await readKept(id, name);
  const isWanted = useTabsStore.getState().going === id;

  if (isWanted) {
    useTabsStore.getState().go(null);
  }

  if (kept === null) {
    if (error === null || error.failure === EStorageFailure.UNREADABLE) {
      dropTab(id);
    }

    return false;
  }

  if (!isWanted) {
    return false;
  }

  showProject(id, kept.project, kept.tie);

  if (!isOurs) {
    useProjectStore.getState().leave(EAway.ELSEWHERE);
  }

  return true;
}

/**
 * @description
 * Go to a project that is open. One the window has read is there at once, as it was left.
 *
 * @param id - The id of the project
 * @returns A promise that settles with whether the project shows
 */
export async function goToTab(id: string): Promise<boolean> {
  const { go, going, tabs } = useTabsStore.getState();
  const tab = tabs.find(candidate => candidate.id === id);

  if (tab === undefined) {
    return false;
  }

  // A double click goes to it twice, and waits for the one reading.
  if (id === going && arriving !== null) {
    return arriving;
  }

  // Whoever goes elsewhere no longer waits for what is being read.
  go(null);

  if (id === useProjectStore.getState().id) {
    return true;
  }

  if (tab.work === null) {
    arriving = readTab(tab);

    return arriving;
  }

  showWork(id, tab.work);

  return true;
}

/**
 * @description
 * Open a project the browser keeps on a tab of its own without going to it, as one of several files that are opened at once.
 * It is read as it is gone to, unless its tab was closed and the browser keeps it as it was then: it is there with its history.
 * One that is open already stays where it is.
 *
 * @param id - The id of the project, which this window holds
 * @param name - What the project is called
 */
export function addTab(id: string, name: string): void {
  const { arrange, closed, shelve, tabs } = useTabsStore.getState();

  if (tabs.every(tab => tab.id !== id)) {
    const shelved = closed.find(tab => tab.id === id);
    const work = shelved?.keptAt === readKeptTime(id) ? shelved.work : null;

    arrange([...tabs, { id, name, work, isAway: false, isBehind: false, isNew: false }]);
    shelve(closed.filter(tab => tab.id !== id));
    keepTabs();
    keepFitted();
  }
}

/**
 * @description
 * Go to the tab at a place of the strip
 *
 * @param index - Which tab, counted from the first, which is 0. A place there is no tab at leads nowhere.
 * @returns A promise that settles with whether the project of the tab shows
 */
export async function goToPlace(index: number): Promise<boolean> {
  return goToTab(useTabsStore.getState().tabs[index]?.id ?? "");
}

/**
 * @description
 * Tell which place of the strip the tab that is on has
 *
 * @returns How many tabs stand before it
 */
export function readPlace(): number {
  const { id } = useProjectStore.getState();

  return Math.max(0, useTabsStore.getState().tabs.findIndex(tab => tab.id === id));
}

/**
 * @description
 * Go to the next tab or the one before, and around at the ends of the strip. While a project is being read it is counted from that one.
 *
 * @param step - 1 for the next one, and -1 for the one before
 * @returns A promise that settles with whether the project of the tab shows
 */
export async function stepTab(step: 1 | -1): Promise<boolean> {
  const { going, tabs } = useTabsStore.getState();
  const from = going === null ? readPlace() : tabs.findIndex(tab => tab.id === going);

  return goToPlace((from + step + tabs.length) % tabs.length);
}

/**
 * @description
 * Put a tab at another place of the strip
 *
 * @param id - The id of its project
 * @param index - How many tabs stand before it from then on
 */
export function moveTab(id: string, index: number): void {
  const { arrange, tabs } = useTabsStore.getState();
  const tab = tabs.find(candidate => candidate.id === id);

  if (tab !== undefined && tabs[index] !== tab) {
    arrange(tabs.filter(other => other !== tab).toSpliced(index, 0, tab));
    keepTabs();
  }
}
