import type { TNullable } from "@eoussama/core";

import type { ITab } from "../types/tab.type.ts";

import { useCustomStore } from "../../state/custom.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useNoticeStore } from "../../state/notice.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { watchDatabase } from "../storage/database.helper.ts";
import { countProjects, listProjects, writeProject } from "../storage/projects.helper.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { findWork, noteKept } from "../tabs/work.helper.ts";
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
 * Keep what this window has of a project again, in a browser whose storage was cleared: the project as it is here, and what ties it to its file
 *
 * @param id - The id of the project
 * @returns A promise that settles with whether the project was kept
 */
async function keepAgain(id: string): Promise<boolean> {
  const work = findWork(id);

  if (work === null) {
    return false;
  }

  const { file } = work.project;
  const mark = readProjectMark(work);
  const [error, summary] = await writeProject(id, snapshotProject(id === useProjectStore.getState().id ? null : work), Date.now());

  if (error !== null) {
    announceUnkept(error.failure, id);

    return false;
  }

  noteKept(summary, mark);

  if (file !== null) {
    await keepTie(id, file);
  }

  return true;
}

/**
 * @description
 * Look whether the browser still has the projects it kept. A user can clear what a browser keeps while the editor is open,
 * which then would go on saying that everything is saved. What this window has is kept again: the projects it has read, which are open, the settings,
 * and the notices that were sent away. One whose tab was closed can still be opened again from here. What is gone is said:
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

  const { arrange, closed, shelve } = useTabsStore.getState();
  const shelved = gone.filter(project => closed.some(tab => tab.id === project.id && tab.work !== null));
  const names = gone.filter(project => !own.includes(project) && !shelved.includes(project)).map(project => project.name);
  const lost = [
    ...(names.length === 0 ? [] : [`${names.length === 1 ? "the project" : "the projects"} ${joinNames(names)}`]),
    ...(useGameStore.getState().game === null ? [] : ["the game's files"]),
    ...(usePictureStore.getState().picture === null ? [] : ["the picture behind the project"]),
    ...(useCustomStore.getState().customs.length === 0 ? [] : ["the files of its custom models"]),
  ];
  const kept: Array<string> = [];

  list([...projects, ...others.filter(project => !ids.has(project.id))]);

  for (const { id } of own) {
    if (await keepAgain(id)) {
      kept.push(findWork(id)?.document.history.present.state.name ?? "");
    }
  }

  // The tab of one that was not read before it was gone has nothing to show.
  const isLost = (tab: Pick<ITab, "id" | "work">): boolean => tab.work === null && gone.some(project => project.id === tab.id) && findWork(tab.id) === null;

  arrange(useTabsStore.getState().tabs.filter(tab => !isLost(tab)));
  // One that was closed is there as it was for as long as the window is, and is no longer held to what the browser kept of it.
  shelve(useTabsStore.getState().closed.filter(tab => !isLost(tab)).map(tab => shelved.some(project => project.id === tab.id) ? { ...tab, keptAt: 0 } : tab));
  keepTabs();
  useSettingsStore.getState().keep();
  useNoticeStore.getState().keep();
  await followGame();

  const said = [
    "The storage of this browser was cleared while SATD was open.",
    ...(kept.length === 0 ? [] : [`${joinNames(kept)} ${kept.length === 1 ? "is kept again, as it is" : "are kept again, as they are"} in this window.`]),
    ...(shelved.length === 0 ? [] : [`${joinNames(shelved.map(project => project.name))} can still be reopened in this window.`]),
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
