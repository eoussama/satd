import { tryCatch } from "@eoussama/core";
import { TEXTS_FILE } from "../consts/worker.const.ts";



/**
 * @description
 * Ask for the file of the language that is spoken once more. The first time the editor opens that file comes before there is a worker, which keeps a language
 * only once it is asked for it: without this the editor would speak English the next time it opens with no network.
 *
 * @returns A promise that settles once it was asked for, whatever came of it
 */
export async function keepLanguage(): Promise<void> {
  const files = performance.getEntriesByType("resource").map(({ name }) => name).filter(name => TEXTS_FILE.test(new URL(name, document.baseURI).pathname.split("/").slice(-2).join("/")));

  await tryCatch(async () => Promise.all([...new Set(files)].map(async file => fetch(file))));
}
