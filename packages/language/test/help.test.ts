import type { THelpTexts } from "../src/types/language.type.ts";

import { describe, expect, it } from "vitest";
import { LANGUAGES } from "../src/consts/language.const.ts";
import english from "../src/help/en.json" with { type: "json" };
import { loadHelp, loadLanguage } from "../src/helpers/load.helper.ts";
import { tHelp } from "../src/helpers/text.helper.ts";



/**
 * @description
 * What has to stand in a text just as it stands in the English one: what stands for a button and for a shortcut, code, and the gaps
 */
const KEPT = /\[\[[^\]]+\]\]|`[^`]+`|\{\w+\}/g;

/**
 * @description
 * The letters a language is written in, for those that are not written in Latin ones
 */
const LETTERS: Readonly<Record<string, RegExp>> = { "ar": /[\u0600-\u06FF]/, "fa": /[\u0600-\u06FF]/, "ru": /\p{Script=Cyrillic}/u, "th": /[\u0E00-\u0E7F]/, "zh-CN": /[\u4E00-\u9FFF]/ };

describe.each(LANGUAGES.map(({ id }) => id))("the help in %s", (language) => {
  /**
   * @description
   * Get everything the help says in the language, with what stands in it for something else
   *
   * @returns Its texts
   */
  const getTexts = async (): Promise<THelpTexts> => (await import(`../src/help/${language}.json`) as { readonly default: THelpTexts }).default;

  it("should have the texts the English has, in the same order, each with something to say", async () => {
    const texts = await getTexts();

    expect(Object.keys(texts)).toEqual(Object.keys(english));
    expect(Object.entries(texts).filter(([, text]) => text === "" || text !== text.trim())).toEqual([]);
  });

  it("should name the same buttons, shortcuts and code, and have the same gaps", async () => {
    const texts = await getTexts();
    const list = (text: string): Array<string> => (text.match(KEPT) ?? []).toSorted();
    const wrong = Object.entries(english).filter(([key, text]) => JSON.stringify(list(texts[key as keyof THelpTexts])) !== JSON.stringify(list(text)));

    expect(wrong.map(([key]) => key)).toEqual([]);
  });

  it("should be in that language", async () => {
    const texts = await getTexts();
    const isOwn = (text: string): boolean => LETTERS[language]?.test(text) ?? true;

    expect(Object.entries(texts).filter(([, text]) => !isOwn(text)).map(([key]) => key)).toEqual([]);

    if (language !== "en") {
      expect(Object.entries(english).filter(([key, text]) => text.length > 30 && texts[key as keyof THelpTexts] === text).map(([key]) => key)).toEqual([]);
    }
  });

  it("should be what is said once it was loaded", async () => {
    await loadLanguage(language);
    await loadHelp();

    expect(tHelp("offline.a")).toBe((await getTexts())["offline.a"]);
  });
});
