import type { THelpTexts, TLanguage, TTexts } from "../types/language.type.ts";

import { getLanguage, speak, speakHelp } from "./text.helper.ts";



/**
 * @description
 * What loads the file of each language. Only the one that is spoken is ever loaded.
 */
const FILES: Readonly<Record<TLanguage, () => Promise<{ readonly default: TTexts }>>> = {
  "ar": async () => import("../texts/ar.json"),
  "bs": async () => import("../texts/bs.json"),
  "de": async () => import("../texts/de.json"),
  "en": async () => import("../texts/en.json"),
  "es": async () => import("../texts/es.json"),
  "fa": async () => import("../texts/fa.json"),
  "fr": async () => import("../texts/fr.json"),
  "id": async () => import("../texts/id.json"),
  "it": async () => import("../texts/it.json"),
  "pl": async () => import("../texts/pl.json"),
  "pt-BR": async () => import("../texts/pt-BR.json"),
  "ro": async () => import("../texts/ro.json"),
  "ru": async () => import("../texts/ru.json"),
  "sr-Latn": async () => import("../texts/sr-Latn.json"),
  "th": async () => import("../texts/th.json"),
  "tr": async () => import("../texts/tr.json"),
  "zh-CN": async () => import("../texts/zh-CN.json"),
};

/**
 * @description
 * What loads the help in each language. It is a file of its own: most of the time nobody reads it.
 */
const HELP_FILES: Readonly<Record<TLanguage, () => Promise<{ readonly default: THelpTexts }>>> = {
  "ar": async () => import("../help/ar.json"),
  "bs": async () => import("../help/bs.json"),
  "de": async () => import("../help/de.json"),
  "en": async () => import("../help/en.json"),
  "es": async () => import("../help/es.json"),
  "fa": async () => import("../help/fa.json"),
  "fr": async () => import("../help/fr.json"),
  "id": async () => import("../help/id.json"),
  "it": async () => import("../help/it.json"),
  "pl": async () => import("../help/pl.json"),
  "pt-BR": async () => import("../help/pt-BR.json"),
  "ro": async () => import("../help/ro.json"),
  "ru": async () => import("../help/ru.json"),
  "sr-Latn": async () => import("../help/sr-Latn.json"),
  "th": async () => import("../help/th.json"),
  "tr": async () => import("../help/tr.json"),
  "zh-CN": async () => import("../help/zh-CN.json"),
};

/**
 * @description
 * Load a language and speak it from now on
 *
 * @param language - The language
 * @returns A promise that settles once it is spoken, or fails where its file cannot be loaded
 */
export async function loadLanguage(language: TLanguage): Promise<void> {
  const { default: texts } = await FILES[language]();

  speak({ language, texts });
}

/**
 * @description
 * Load the help in the language that is spoken
 *
 * @returns A promise that settles once it can be read, or fails where its file cannot be loaded
 */
export async function loadHelp(): Promise<void> {
  const { default: texts } = await HELP_FILES[getLanguage()]();

  speakHelp(texts);
}
