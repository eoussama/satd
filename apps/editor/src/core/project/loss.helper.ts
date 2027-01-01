import type { TNullable } from "@eoussama/core";

import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { IProjectSummary } from "../types/storage.type.ts";
import type { ITab } from "../types/tab.type.ts";

import { isDefined } from "@eoussama/core";
import { t } from "@satd/language";
import { useCustomStore } from "../../state/custom.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useNoticeStore } from "../../state/notice.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { readPrefabs } from "../prefab/known.helper.ts";
import { toPrefabProject } from "../prefab/library.helper.ts";
import { watchDatabase } from "../storage/database.helper.ts";
import { countProjects, listProjects, writeProject } from "../storage/projects.helper.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { findAnyWork, findWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { joinNames } from "../utils/names.ts";
import { listHeldElsewhere, releaseProject } from "../window/hold.helper.ts";
import { inTurn, retryKeeping, settleKept } from "./autosave.helper.ts";
import { announceUnkept } from "./failure.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { isProjectKept, snapshotProject } from "./snapshot.helper.ts";
import { keepTie } from "./tie.helper.ts";



/**
 * @description
 * How many times the browser closed the database by itself so far, which it does as its data is cleared
 */
let closings = 0;

/**
 * @description
 * How many of those everything was found to be there after, or was kept again
 */
let settled = 0;

/**
 * @description
 * How much of what the browser keeps is nothing the lists show, such as a project a newer version of the editor kept
 */
let unlisted = 0;

/**
 * @description
 * What was said of what the browser cleared while something of it is to be tried again, or null while nothing is
 */
let said: TNullable<string> = null;

/**
 * @description
 * Keep what this window has of a project again, in a browser whose storage was cleared: the project as it is here, and what ties it to its file.
 * Of a prefab that is not open the window has what is in it.
 *
 * @param id - The id of the project
 * @param prefab - The prefab it is, or undefined for a project that is none
 * @param begun - How many times the browser had closed the database as this was begun with. Once it did again nothing is said: it is looked at once more.
 * @returns A promise that settles with whether the project was kept
 */
async function keepAgain(id: string, prefab: IKnownPrefab | undefined, begun: number): Promise<boolean> {
  const work = findAnyWork(id);

  if (work === null) {
    const [, summary] = prefab === undefined ? [] : await writeProject(id, toPrefabProject(prefab), Date.now());

    if (isDefined(summary)) {
      useProjectStore.getState().keep(summary, null);
    }

    return isDefined(summary);
  }

  const { file } = work.project;
  const mark = readProjectMark(work);
  const project = snapshotProject(id === useProjectStore.getState().id ? null : work);
  const [error, summary] = await writeProject(id, project, Date.now());

  if (error !== null) {
    if (closings === begun) {
      announceUnkept(error.failure, id);
    }

    return false;
  }

  const { closed, shelve } = useTabsStore.getState();

  settleKept(summary, mark, project.editor.prefab);
  shelve(closed.map(tab => tab.id === id ? { ...tab, keptAt: summary.updatedAt } : tab));
  if (file !== null) {
    await keepTie(id, file);
  }

  return true;
}

/**
 * @description
 * List what the browser keeps beside what is listed here: what a window kept that was gone before it could tell of it.
 * What was listed as the browser was asked and is not anymore was deleted meanwhile, and stays off the list.
 *
 * @param before - What was listed as the browser was asked
 * @param projects - What it keeps
 */
function listAll(before: ReadonlyArray<IProjectSummary>, projects: ReadonlyArray<IProjectSummary>): void {
  const { list, projects: now } = useProjectStore.getState();
  const known = new Set([...before, ...now].map(({ id }) => id));
  const added = projects.filter(({ id }) => !known.has(id));

  if (added.length > 0) {
    list([...now, ...added].toSorted((first, second) => second.updatedAt - first.updatedAt));
  }
}

/**
 * @description
 * Look whether the browser still has the projects it kept. A user can clear what a browser keeps while the editor is open,
 * which then would go on saying that everything is saved. What this window has is kept again: the projects it has read, which are open or whose tab was closed, the settings,
 * the palettes, and the notices that were sent away. What is gone is said:
 * the other projects, the game's files, and what lies beside the projects. A single project that is missing and that this window has nothing of
 * is only taken out of the list, and one that is there and not listed comes in.
 * A project another window has is that window's to keep again, and is not told of here. One this window only shows is its own to keep once the other is gone.
 * A browser clears what it keeps bit by bit. So what is missing after it closed the database was cleared, though there is something there again by then,
 * and what it did not take is tried again the next time.
 * What is deleted while this goes on is no longer listed, and is not kept again.
 *
 * @returns A promise that settles once the browser keeps what this window has
 */
async function look(): Promise<void> {
  const { projects: before, forget } = useProjectStore.getState();
  const begun = closings;
  const isCleared = begun > settled;
  const [, count] = before.length === 0 ? [null, 0] : await countProjects();

  // How many there are after a clearing says nothing: other windows can have kept as many since.
  if (count === null || (!isCleared && count - unlisted === before.length)) {
    return;
  }

  const [error, projects] = await listProjects();

  if (error !== null) {
    return;
  }

  unlisted = Math.max(0, count - projects.length);

  const elsewhere = await listHeldElsewhere();
  const ids = new Set(projects.map(project => project.id));
  const listed = before.filter(({ id }) => isProjectKept(id));
  const others = listed.filter(({ id }) => elsewhere.has(id));
  const known = listed.filter(project => !others.includes(project));
  const gone = known.filter(project => !ids.has(project.id));
  const own = gone.filter(project => findAnyWork(project.id) !== null);

  if (gone.length === 0 || (!isCleared && gone.length < known.length && own.length === 0)) {
    gone.forEach(project => forget(project.id));
    listAll(before, projects);
    settled = begun;

    return;
  }

  // What is in the prefabs is known whether they are open or not.
  const prefabs = readPrefabs();
  const again = gone.filter(project => findAnyWork(project.id) !== null || prefabs.has(project.id));
  const names = gone.filter(project => !again.includes(project)).map(project => project.name);
  const lost = [
    ...(names.length === 0 ? [] : [t("project.theProjectsNames", { count: names.length, names: joinNames(names) })]),
    ...(useGameStore.getState().game === null ? [] : [t("project.theGamesFiles")]),
    // One of San Andreas is the editor's, and is there again as it is asked for.
    ...(usePictureStore.getState().picture === null || useViewStore.getState().background.scene !== undefined ? [] : [t("project.thePictureBehindTheProject")]),
    ...(useCustomStore.getState().customs.length === 0 ? [] : [t("project.theFilesOfItsCustomModels")]),
  ];
  const kept: Array<string> = [];
  const left = new Set(gone.map(({ id }) => id));
  let missed = 0;

  for (const { id } of again) {
    const isKept = await inTurn(async () => isProjectKept(id) ? keepAgain(id, prefabs.get(id), begun) : null);

    if (isKept === null) {
      continue;
    }

    if (isKept) {
      kept.push(findAnyWork(id)?.document.history.present.state.name ?? prefabs.get(id)?.document.name ?? "");
    }

    // One that is open is tried again as any is that the browser does not take, once that was said. Any other stays listed, to be found missing the next time.
    if (isKept || findWork(id)?.project.status !== ESaveStatus.FAILED) {
      left.delete(id);
      missed += isKept ? 0 : 1;
    }
  }

  left.forEach(forget);
  listAll(before, projects);
  settled = missed === 0 ? begun : settled;

  // The tab of one that was not read before it was gone has nothing to show.
  const { arrange, closed, shelve, tabs } = useTabsStore.getState();
  const isLost = (tab: Pick<ITab, "id" | "work">): boolean => tab.work === null && gone.some(project => project.id === tab.id) && findWork(tab.id) === null;

  tabs.filter(isLost).forEach(({ id }) => releaseProject(id));
  arrange(tabs.filter(tab => !isLost(tab)));
  shelve(closed.filter(tab => !isLost(tab)));
  keepTabs();
  useSettingsStore.getState().keep();
  useNoticeStore.getState().keep();
  usePaletteStore.getState().keep();
  await followGame();

  const text = [
    t("project.theStorageOfThisBrowserWasCleared"),
    ...(kept.length === 0 ? [] : [t("project.namesAreKeptAgain", { count: kept.length, names: joinNames(kept) })]),
    ...(lost.length === 0 ? [] : [t("project.thisIsGoneLost", { lost: lost.join("; ") })]),
  ].join(" ");

  // While something is tried again as the user comes back, the same is not said each time.
  if (text !== said) {
    notify(text, { tone: EToastTone.ERROR });
  }

  said = missed === 0 ? null : text;
}

/**
 * @description
 * The look at the storage that is under way, or null. Several things can ask for one at once.
 */
let looking: TNullable<Promise<void>> = null;

/**
 * @description
 * How many times a look was asked for. What is asked for while one is under way may be of something that one is past.
 */
let asked = 0;

/**
 * @description
 * Look at the storage, and once more for as long as that was asked for meanwhile
 *
 * @returns A promise that settles once nobody asks anymore
 */
async function lookOver(): Promise<void> {
  let seen: number;

  do {
    seen = asked;
    await look();
  } while (seen !== asked);
}

/**
 * @description
 * Look whether the browser still has the projects it kept. While that is being looked at already it is looked at once more after that.
 *
 * @returns A promise that settles once it was looked at, and what is gone was said
 */
export async function lookAtStorage(): Promise<void> {
  asked++;
  looking ??= lookOver().finally(() => {
    looking = null;
  });

  return looking;
}

/**
 * @description
 * Follow what becomes of the storage of the browser, with no component in between:
 *
 * - It is looked at as the browser closes the database by itself, which it does as its data is cleared, and as the user comes back to the window.
 * - The projects the browser could not keep are tried again as the user comes back to the window: they may have made room meanwhile,
 *   or closed the window that was in the way.
 *
 * @returns Stops the following
 */
export function watchStorage(): () => void {
  /**
   * @description
   * Look at the storage, and try again to keep what it did not take
   */
  const onReturn = (): void => {
    if (document.visibilityState !== "visible") {
      return;
    }

    void lookAtStorage();
    retryKeeping();
  };

  // A window nobody looks at can be closed before anyone comes back to it, with what only that one has.
  const stop = watchDatabase(() => {
    closings++;
    void lookAtStorage();
    retryKeeping();
  });

  window.addEventListener("focus", onReturn);
  document.addEventListener("visibilitychange", onReturn);

  return () => {
    stop();
    window.removeEventListener("focus", onReturn);
    document.removeEventListener("visibilitychange", onReturn);
  };
}
