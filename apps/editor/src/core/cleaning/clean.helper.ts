import type { TNullable, TResult } from "@eoussama/core";

import type { ITally, IUses } from "../types/cleaning.type.ts";

import { tryCatch } from "@eoussama/core";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { CLEANING_DELAY, CLEANING_START } from "../consts/cleaning.const.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { StorageError } from "../errors/storage.error.ts";
import { getGameClient } from "../game/client.helper.ts";
import { formatBytes, formatFiles } from "../game/format.helper.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { deleteCustomFiles } from "../storage/customs.helper.ts";
import { deletePictures } from "../storage/pictures.helper.ts";
import { deleteTies } from "../storage/ties.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { doAlone, isAlone } from "../window/company.helper.ts";
import { surveyStorage } from "./survey.helper.ts";
import { holdUses } from "./uses.helper.ts";



/**
 * @description
 * Waits for the cleaning that is due, or null while none is
 */
let timer: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * Take files that were kept for models out of the browser, and note how much is kept of the game then.
 * The model of any of them is read from the game folder again when it is next shown.
 *
 * @param paths - The places of the files in the game's folder
 * @returns A promise that settles with whether they are gone
 */
export async function dropModels(paths: ReadonlyArray<string>): Promise<boolean> {
  if (paths.length === 0) {
    return true;
  }

  const [error, left] = await tryCatch(async () => getGameClient().drop(paths));

  if (error !== null) {
    return false;
  }

  useGameStore.getState().recount(left);

  return true;
}

/**
 * @description
 * How many things are being taken in that are kept before anything is known to use them
 */
let pauses = 0;

/**
 * @description
 * Keep the storage from being cleaned while something is taken in that is kept before the project knows of it,
 * as the files of a custom model are
 *
 * @returns Lets it be cleaned again, which is then due: what was taken in may have taken the place of something
 */
export function pauseCleaning(): () => void {
  pauses++;

  return () => {
    pauses--;
    cleanSoon();
  };
}

/**
 * @description
 * Take what nothing uses anymore out of the browser: the files of models no project shows, those of custom models no project has,
 * and the pictures and the ties of projects that are gone. Whatever a project or an undo still needs stays.
 * It is only done while no other window of the editor is open, whose undo steps are not known here. When the project was edited,
 * or something was taken in, while the storage was looked at, what was found no longer holds, and it is looked at again in a while.
 *
 * @returns A promise that settles with how much was taken out, or with the error that says why nothing was, or not all of it
 */
export async function cleanStorage(): Promise<TResult<Error, ITally>> {
  const result = await doAlone<TNullable<TResult<Error, ITally>>>(async () => {
    // What this window has yet to keep is among the projects then, for the next look too.
    await keepProject();

    const { history: { present } } = useDocumentStore.getState();
    const { customs: entries } = useCustomStore.getState();
    const [error, survey] = await surveyStorage();

    if (error !== null) {
      return [error, null];
    }

    // One that opened meanwhile did not wait for a look that takes long.
    if (!await isAlone()) {
      return null;
    }

    if (pauses > 0 || useDocumentStore.getState().history.present !== present || useCustomStore.getState().customs !== entries) {
      cleanSoon();

      return [new Error("The project was changed meanwhile. Try again."), null];
    }

    const { models, customs, pictures, ties, tally } = survey.unused;
    const [[unlet], [undeleted], [untied], isDropped] = await Promise.all([deleteCustomFiles(customs), deletePictures(pictures), deleteTies(ties), dropModels(models)]);
    const failure = unlet ?? undeleted ?? untied ?? (isDropped ? null : new StorageError(EStorageFailure.FAILED));

    return failure === null ? [null, tally] : [failure, null];
  });

  return result ?? [new Error("SATD is open in another window, which may still need it to undo something. Close that one first."), null];
}

/**
 * @description
 * Say what a letting go came to, and try again to keep a project there was no room for
 *
 * @param message - What to say
 */
function concludeLettingGo(message: string): void {
  notify(message);

  if (useProjectStore.getState().status === ESaveStatus.FAILED) {
    void keepProject();
  }
}

/**
 * @description
 * Take what nothing uses anymore out of the browser because the user asked, and say what came of it
 *
 * @returns A promise that settles once it is gone, or was said not to be
 */
export async function letUnusedGo(): Promise<void> {
  const [error, tally] = await cleanStorage();

  if (error !== null) {
    notify(`What no project uses could not be let go of. ${error.message}`, { tone: EToastTone.ERROR });
  }
  else {
    concludeLettingGo(`Let go of ${formatFiles(tally.count)} no project used, ${formatBytes(tally.bytes)}.`);
  }
}

/**
 * @description
 * Take every file that was kept for the game's models out of the browser because the user asked, the ones projects show included,
 * and say what that means: each is read from the game folder again
 *
 * @returns A promise that settles once they are gone, or were said not to be
 */
export async function letModelsGo(): Promise<void> {
  const [, files] = await tryCatch(async () => getGameClient().unused([], []));

  if (files === null || !await dropModels(files.map(file => file.path))) {
    notify("The models could not be let go of. The storage of this browser failed. Try again, or reload SATD.", { tone: EToastTone.ERROR });

    return;
  }

  const bytes = files.reduce((sum, file) => sum + file.size, 0);

  concludeLettingGo(`Let go of ${formatFiles(files.length)} of models, ${formatBytes(bytes)}. A model is read from your game folder again when it is next shown.`);
}

/**
 * @description
 * Clean the storage in a while, once nothing more was let go of meanwhile
 *
 * @param delay - How long to wait, in milliseconds
 */
export function cleanSoon(delay: number = CLEANING_DELAY): void {
  if (timer !== null) {
    clearTimeout(timer);
  }

  timer = setTimeout(() => {
    timer = null;
    void cleanStorage();
  }, delay);
}

/**
 * @description
 * Count something as used until it can no longer be brought back, and have the storage cleaned then
 *
 * @param uses - What it uses
 * @returns Lets go of it, once it can no longer be brought back
 */
export function holdUntilGone(uses: IUses): () => void {
  const release = holdUses(uses);

  return () => {
    release();
    cleanSoon();
  };
}

/**
 * @description
 * Clean the storage a while after the editor opened, for whatever was left behind on an earlier visit:
 * a window that was closed before an undo ran out, or while another one was open
 *
 * @returns Gives up on the cleaning that is due
 */
export function watchLeftovers(): () => void {
  cleanSoon(CLEANING_START);

  return () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
}
