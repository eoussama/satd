import { tryCatch, tryCatchSync, wait } from "@eoussama/core";
import { FAILURE_WAIT } from "../consts/loading.const.ts";
import { EMPTY_STORAGE_KEY } from "../consts/storage.const.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { writeStorage } from "../storage/storage.helper.ts";



/*
 * What goes on once the editor could not be drawn, and all of it is gone from the window with everything that lived for as long as it showed.
 * Nothing here can count on what failed: whatever is asked for may fail as well, and then only that is missing.
 */

/**
 * @description
 * Go on keeping the projects in the browser, as the editor did while it showed: what was changed a moment before is kept in a moment,
 * the browser asks before the window closes over what it could not keep, and what is left all the same is put aside.
 *
 * @returns Stops that
 */
export function goOnKeeping(): () => void {
  const [, stop] = tryCatchSync<Error, () => void>(() => watchProject());

  return () => stop?.();
}

/**
 * @description
 * Load the page again, once the browser has kept what it has yet to keep, or has had some time to
 *
 * @returns A promise that settles once the page is being loaded
 */
export async function loadAgain(): Promise<void> {
  await Promise.race([tryCatch<Error, void>(async () => keepProjects()), wait(FAILURE_WAIT)]);
  window.location.reload();
}

/**
 * @description
 * Load the page again with an empty project shown, for one that stops the editor each time it is. That stays on its tab with the others.
 *
 * @returns A promise that settles once the page is being loaded
 */
export async function loadEmpty(): Promise<void> {
  writeStorage(EMPTY_STORAGE_KEY, true, EStorageArea.WINDOW);
  await loadAgain();
}
