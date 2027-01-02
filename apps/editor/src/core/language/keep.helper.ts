import { tryCatch } from "@eoussama/core";
import { DEFAULT_LANGUAGE } from "@satd/language";
import { HELP_FILE, TEXTS_FILE } from "../consts/worker.const.ts";



/**
 * @description
 * Ask for the file of the language that is spoken once more, and for that of the help where it was loaded. The first time the editor opens they come before there is a worker,
 * which keeps a language only once it is asked for it: without this the editor would speak English the next time it opens with no network.
 * English is not asked for: the worker keeps that in any case.
 *
 * @returns A promise that settles once it was asked for, whatever came of it
 */
export async function keepLanguage(): Promise<void> {
  const files = performance.getEntriesByType("resource").map(({ name }) => name).filter((name) => {
    const file = new URL(name, document.baseURI).pathname.split("/").slice(-2).join("/");
    const [, language = DEFAULT_LANGUAGE] = TEXTS_FILE.exec(file) ?? HELP_FILE.exec(file) ?? [];

    return language !== DEFAULT_LANGUAGE;
  });

  await tryCatch(async () => Promise.all([...new Set(files)].map(async file => fetch(file))));
}
