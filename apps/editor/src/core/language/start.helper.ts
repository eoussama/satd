import type { TLanguage } from "@satd/language";

import { isObject, tryCatch } from "@eoussama/core";
import { DEFAULT_LANGUAGE, isLanguage, LANGUAGES, loadLanguage, pickLanguage } from "@satd/language";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { readStorage } from "../storage/storage.helper.ts";



/**
 * @description
 * Tell which language the editor is to speak: the one that was chosen, or else the first one of those the browser asks for that it knows.
 * The settings are read as they are kept: nothing else of the editor is there yet.
 *
 * @returns The language
 */
export function readLanguage(): TLanguage {
  const chosen = readStorage(SETTINGS_STORAGE_KEY, value => isObject(value) && isObject(value.editor) ? value.editor.language : null);

  return isLanguage(chosen) ? chosen : pickLanguage(navigator.languages);
}

/**
 * @description
 * Have the editor speak the language it is to speak, before anything of it is loaded: much of what it says is read as its files are.
 * A language whose file cannot be had, as with no network, gives way to English, which the browser keeps with the editor.
 * The page is told the language and which way it runs.
 *
 * @returns A promise that settles once the editor can be loaded, or fails where there is not even English
 */
export async function startLanguage(): Promise<void> {
  const wanted = readLanguage();
  const [error] = await tryCatch(async () => loadLanguage(wanted));

  if (error !== null) {
    await loadLanguage(DEFAULT_LANGUAGE);
  }

  const spoken = error === null ? wanted : DEFAULT_LANGUAGE;

  document.documentElement.lang = spoken;
  document.documentElement.dir = LANGUAGES.find(({ id }) => id === spoken)?.direction ?? "ltr";
}
