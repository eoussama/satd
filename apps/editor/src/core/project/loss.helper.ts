import type { TNullable } from "@eoussama/core";

import { useCustomStore } from "../../state/custom.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useNoticeStore } from "../../state/notice.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage.const.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { watchDatabase } from "../storage/database.helper.ts";
import { countProjects, listProjects, writeProject } from "../storage/projects.helper.ts";
import { writeStorage } from "../storage/storage.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { joinNames } from "../utils/names.ts";
import { listHeldElsewhere } from "../window/hold.helper.ts";
import { keepProject } from "./autosave.helper.ts";
import { announceUnkept } from "./failure.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";
import { keepTie } from "./tie.helper.ts";



/**
 * @description
 * Keep what this window has again, in a browser whose storage was cleared: the project as it is here, what ties it to its file,
 * the settings, and the notices that were sent away
 *
 * @returns A promise that settles with whether the project was kept
 */
async function keepAgain(): Promise<boolean> {
  const { id, file, keep } = useProjectStore.getState();
  const mark = readProjectMark();
  const [error, summary] = await writeProject(id, snapshotProject(), Date.now());

  writeStorage(PROJECT_STORAGE_KEY, id);
  writeStorage(PROJECT_STORAGE_KEY, id, EStorageArea.WINDOW);
  useSettingsStore.getState().keep();
  useNoticeStore.getState().keep();

  if (error !== null) {
    announceUnkept(error.failure);

    return false;
  }

  keep(summary, mark);

  if (file !== null) {
    await keepTie(id, file);
  }

  return true;
}

/**
 * @description
 * Look whether the browser still has the projects it kept. A user can clear what a browser keeps while the editor is open,
 * which then would go on saying that everything is saved. What this window has is kept again, and what is gone is said:
 * the other projects, the game's files, and what lies beside the project. A single project that is missing was deleted
 * in another window, and is only taken out of the list.
 * A project another window has is that window's to keep again, and is not told of here: neither one it edits,
 * nor the one this window shows without editing it, which is looked for as this window goes on with it.
 *
 * @returns A promise that settles once the browser keeps what this window has
 */
async function look(): Promise<void> {
  const { id, away, projects: listed, list, forget } = useProjectStore.getState();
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
  const others = listed.filter(project => project.id === id ? away !== null : elsewhere.has(project.id));
  const known = listed.filter(project => !others.includes(project));
  const gone = known.filter(project => !ids.has(project.id));
  const isOwnGone = gone.some(project => project.id === id);

  if (gone.length < known.length && !isOwnGone) {
    gone.forEach(project => forget(project.id));

    return;
  }

  if (gone.length === 0) {
    return;
  }

  const { name } = snapshotProject().document;
  const names = gone.filter(project => project.id !== id).map(project => project.name);
  const lost = [
    ...(names.length === 0 ? [] : [`${names.length === 1 ? "the project" : "the projects"} ${joinNames(names)}`]),
    ...(useGameStore.getState().game === null ? [] : ["the game's files"]),
    ...(usePictureStore.getState().picture === null ? [] : ["the picture behind the project"]),
    ...(useCustomStore.getState().customs.length === 0 ? [] : ["the files of its custom models"]),
  ];

  list([...projects, ...others.filter(project => !ids.has(project.id))]);

  const isKept = isOwnGone && await keepAgain();

  await followGame();

  const said = [
    "The storage of this browser was cleared while SATD was open.",
    ...(isKept ? [`${name} is kept again, as it is in this window.`] : []),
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
 * - A project the browser could not keep is tried again as the user comes back to the window: they may have made room meanwhile,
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

    if (useProjectStore.getState().status === ESaveStatus.FAILED) {
      void keepProject();
    }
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
