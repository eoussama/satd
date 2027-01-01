import type { TLanguage, TTexts } from "../types/language.type.ts";

import { speak } from "./text.helper.ts";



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
 * Load a language and speak it from now on
 *
 * @param language - The language
 * @returns A promise that settles once it is spoken, or fails where its file cannot be loaded
 */
export async function loadLanguage(language: TLanguage): Promise<void> {
  const { default: texts } = await FILES[language]();

  speak({ language, texts });
}
