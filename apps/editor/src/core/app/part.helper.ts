import type { TNullable, TResult } from "@eoussama/core";

import type { TPartFailure } from "../enums/part-failure.enum.ts";
import type { IPart } from "../types/part.type.ts";

import { tryCatch, wait } from "@eoussama/core";
import { IDLE_LIMIT, IDLE_WAIT, REFRESH_WAIT } from "../consts/loading.const.ts";
import { WORKER_FILE } from "../consts/worker.const.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";



/**
 * @description
 * Read what the server has now of the service worker, which lists every file of the version it is of, and is never kept by the browser
 *
 * @returns A promise that settles with the worker's source, or with null when the server does not answer or has none
 */
async function readWorker(): Promise<TNullable<string>> {
  const [, source] = await tryCatch<Error, TNullable<string>>(async () => {
    const response = await fetch(`./${WORKER_FILE}`, { cache: "no-store" });

    return response.ok ? response.text() : null;
  });

  return source;
}

/**
 * @description
 * Find out why a part could not be loaded, by what the server has now. A new version of the editor that was published
 * since this one was opened takes the files of this one with it: once the worker of the server no longer lists the script this page runs,
 * the page is of another version.
 * While it does, a part that fails time after time is one the browser no longer asks for.
 *
 * @param isAgain - Whether the part could not be loaded before
 * @returns A promise that settles with why, as far as the server answers
 */
async function findFailure(isAgain: boolean): Promise<TPartFailure> {
  const script = document.querySelector<HTMLScriptElement>("script[type=module][src]")?.src.split("/").pop();
  const listed = await readWorker();

  if (script === undefined || listed === null) {
    return EPartFailure.UNREACHED;
  }

  return !listed.includes(script) ? EPartFailure.REPLACED : isAgain ? EPartFailure.HELD : EPartFailure.UNREACHED;
}

/**
 * @description
 * Have the browser get the scripts of the version the server has now, before the editor is opened again for one it could not get.
 * Safari goes on with what it heard of a file though the page is reloaded, until something else asks for that file.
 * What the browser has of them is not fetched again, and the rest is what the editor needs next.
 *
 * @returns A promise that settles once they are there, or have had some time to be
 */
export async function refreshParts(): Promise<void> {
  const files = (await readWorker())?.match(/\.\/assets\/[^"]+\.js/g) ?? [];

  await Promise.race([Promise.allSettled(files.map(async file => (await fetch(file)).arrayBuffer())), wait(REFRESH_WAIT)]);
}

/**
 * @description
 * Make a part of the editor that is loaded the first time it is asked for, and is there at once from then on.
 * One that could not be loaded is asked for again the next time.
 *
 * @param load - Loads it, such as `async () => import("./SettingsBody.tsx")`
 * @returns The part
 */
export function createPart<T extends object>(load: () => Promise<T>): IPart<T> {
  let loaded: TNullable<T> = null;
  let hasFailed = false;
  let arrive: (part: T) => void = () => {};

  const arrival = new Promise<T>((resolve) => {
    arrive = resolve;
  });

  return {
    arrival,
    get: () => loaded,
    load: async (): Promise<TResult<PartError, T>> => {
      if (loaded !== null) {
        return [null, loaded];
      }

      const [error, part] = await tryCatch<Error, T>(load);

      if (error !== null) {
        const failure = await findFailure(hasFailed);

        hasFailed = true;

        return [new PartError(failure), null];
      }

      loaded = part;
      arrive(part);

      return [null, part];
    },
  };
}

/**
 * @description
 * Wait for a moment in which the page has nothing else to do. A browser that does not tell of one is given a little while.
 *
 * @returns A promise that settles then, or after some time without such a moment
 */
async function waitForIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(() => resolve(), { timeout: IDLE_LIMIT });
    }
    else {
      setTimeout(resolve, IDLE_WAIT);
    }
  });
}

/**
 * @description
 * Load parts of the editor before they are asked for, one after another and each in a moment in which the page has nothing else to do,
 * so that whatever is opened later opens at once. The first that cannot be loaded ends it:
 * the others would not be either, and each is asked for again once it is opened.
 *
 * @param parts - The parts, the ones that are likely to be opened first before the others
 * @returns A promise that settles once they are loaded, or one could not be
 */
export async function loadAhead(parts: ReadonlyArray<IPart<object>>): Promise<void> {
  for (const part of parts) {
    await waitForIdle();

    const [error] = await part.load();

    if (error !== null) {
      return;
    }
  }
}
