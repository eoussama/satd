/**
 * @description
 * The languages the editor speaks, each called what the people who speak it call it, in the order of the Latin letters with the others behind.
 * Each has a file of its own in the folder of the texts.
 */
export const LANGUAGES = [
  { id: "id", name: "Bahasa Indonesia", direction: "ltr" },
  { id: "bs", name: "Bosanski", direction: "ltr" },
  { id: "de", name: "Deutsch", direction: "ltr" },
  { id: "en", name: "English", direction: "ltr" },
  { id: "es", name: "Español", direction: "ltr" },
  { id: "fr", name: "Français", direction: "ltr" },
  { id: "it", name: "Italiano", direction: "ltr" },
  { id: "pl", name: "Polski", direction: "ltr" },
  { id: "pt-BR", name: "Português (Brasil)", direction: "ltr" },
  { id: "ro", name: "Română", direction: "ltr" },
  { id: "sr-Latn", name: "Srpski", direction: "ltr" },
  { id: "tr", name: "Türkçe", direction: "ltr" },
  { id: "ru", name: "Русский", direction: "ltr" },
  { id: "ar", name: "العربية", direction: "rtl" },
  { id: "fa", name: "فارسی", direction: "rtl" },
  { id: "th", name: "ไทย", direction: "ltr" },
  { id: "zh-CN", name: "简体中文", direction: "ltr" },
] as const;

/**
 * @description
 * The language every text is written in first, which is spoken where none of the others is asked for
 */
export const DEFAULT_LANGUAGE = "en";
