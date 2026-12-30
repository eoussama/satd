import type { TNullable } from "@eoussama/core";

import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { ITab } from "../types/tab.type.ts";

import { isDefined } from "@eoussama/core";
import { useCustomStore } from "../../state/custom.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useNoticeStore } from "../../state/notice.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { toPrefabProject } from "../prefab/library.helper.ts";
import { readPrefabs } from "../prefab/own.helper.ts";
import { watchDatabase } from "../storage/database.helper.ts";
import { countProjects, listProjects, writeProject } from "../storage/projects.helper.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { findAnyWork, findWork, noteKept } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { joinNames } from "../utils/names.ts";
import { listHeldElsewhere } from "../window/hold.helper.ts";
import { retryKeeping } from "./autosave.helper.ts";
import { announceUnkept } from "./failure.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";
import { keepTie } from "./tie.helper.ts";



/**
 * @description
 * Keep what this window has of a project again, in a browser whose storage was cleared: the project as it is here, and what ties it to its file.
 * Of a prefab that is not open the window has what is in it.
 *
 * @param id - The id of the project
 * @param prefab - The prefab it is, or undefined for a project that is none
 * @returns A promise that settles with whether the project was kept
 */
async function keepAgain(id: string, prefab: IKnownPrefab | undefined): Promise<boolean> {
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
    announceUnkept(error.failure, id);

    return false;
  }

  const { closed, shelve } = useTabsStore.getState();

  noteKept(summary, mark, project.editor.prefab);
  shelve(closed.map(tab => tab.id === id ? { ...tab, keptAt: summary.updatedAt } : tab));
  if (file !== null) {
    await keepTie(id, file);
  }

  return true;
}

/**
 * @description
 * Look whether the browser still has the projects it kept. A user can clear what a browser keeps while the editor is open,
 * which then would go on saying that everything is saved. What this window has is kept again: the projects it has read, which are open or whose tab was closed, the settings,
 * and the notices that were sent away. What is gone is said:
 * the other projects, the game's files, and what lies beside the projects. A single project that is missing was deleted
 * in another window, and is only taken out of the list.
 * A project another window has is that window's to keep again, and is not told of here: neither one it edits,
 * nor one this window shows without editing it, which is looked for as this window goes on with it.
 *
 * @returns A promise that settles once the browser keeps what this window has
 */
async function look(): Promise<void> {
  const { projects: listed, list, forget } = useProjectStore.getState();
  const [, count] = listed.length === 0 ? [null, null] : await countProjects();

  if (count === null || count >= listed.length) {
    return;
  }

  const [error, projects] = await listProjects();

  if (error !== null) {
    return;
  }

  const elsewhere = await listHeldElsewhere();
  const ids = new Set(projects.map(project => project.id));
  const others = listed.filter(({ id }) => (findWork(id)?.project.away ?? null) !== null || elsewhere.has(id));
  const known = listed.filter(project => !others.includes(project));
  const gone = known.filter(project => !ids.has(project.id));
  const own = gone.filter(project => findWork(project.id) !== null);

  if (gone.length < known.length && own.length === 0) {
    gone.forEach(project => forget(project.id));

    return;
  }

  if (gone.length === 0) {
    return;
  }

  // What is in the prefabs is known whether they are open or not. The store forgets them with the list.
  const prefabs = readPrefabs();
  const again = gone.filter(project => findAnyWork(project.id) !== null || prefabs.has(project.id));
  const names = gone.filter(project => !again.includes(project)).map(project => project.name);
  const lost = [
    ...(names.length === 0 ? [] : [`${names.length === 1 ? "the project" : "the projects"} ${joinNames(names)}`]),
    ...(useGameStore.getState().game === null ? [] : ["the game's files"]),
    // One of San Andreas is the editor's, and is there again as it is asked for.
    ...(usePictureStore.getState().picture === null || useViewStore.getState().background.scene !== undefined ? [] : ["the picture behind the project"]),
    ...(useCustomStore.getState().customs.length === 0 ? [] : ["the files of its custom models"]),
  ];
  const kept: Array<string> = [];

  list([...projects, ...others.filter(project => !ids.has(project.id))]);

  for (const { id } of again) {
    if (await keepAgain(id, prefabs.get(id))) {
      kept.push(findAnyWork(id)?.document.history.present.state.name ?? prefabs.get(id)?.document.name ?? "");
    }
  }

  // The tab of one that was not read before it was gone has nothing to show.
  const { arrange, closed, shelve, tabs } = useTabsStore.getState();
  const isLost = (tab: Pick<ITab, "id" | "work">): boolean => tab.work === null && gone.some(project => project.id === tab.id) && findWork(tab.id) === null;

  arrange(tabs.filter(tab => !isLost(tab)));
  shelve(closed.filter(tab => !isLost(tab)));
  keepTabs();
  useSettingsStore.getState().keep();
  useNoticeStore.getState().keep();
  await followGame();

  const said = [
    "The storage of this browser was cleared while SATD was open.",
    ...(kept.length === 0 ? [] : [`${joinNames(kept)} ${kept.length === 1 ? "is kept again, as it is" : "are kept again, as they are"} in this window.`]),
    ...(lost.length === 0 ? [] : [`This is gone: ${lost.join("; ")}.`]),
  ];

  notify(said.join(" "), { tone: EToastTone.ERROR });
}

/**
 * @description
 * The look at the storage that is under way, or null. Several things can ask for one at once, and one look tells them all.
 */
let looking: TNullable<Promise<void>> = null;

/**
 * @description
 * Look whether the browser still has the projects it kept, unless that is being looked at already
 *
 * @returns A promise that settles once it was looked at, and what is gone was said
 */
export async function lookAtStorage(): Promise<void> {
  looking ??= look().finally(() => {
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

  const stop = watchDatabase(onReturn);

  window.addEventListener("focus", onReturn);
  document.addEventListener("visibilitychange", onReturn);

  return () => {
    stop();
    window.removeEventListener("focus", onReturn);
    document.removeEventListener("visibilitychange", onReturn);
  };
}
