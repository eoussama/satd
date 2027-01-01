import type { TTexts } from "../../src/types/language.type.ts";

import { afterEach, describe, expect, it } from "vitest";
import { LANGUAGES } from "../../src/consts/language.const.ts";
import { joinParts, listWords } from "../../src/helpers/list.helper.ts";
import { loadLanguage } from "../../src/helpers/load.helper.ts";
import { formatWhole, getNumberRules } from "../../src/helpers/number.helper.ts";
import { getLanguage, getSpoken, inOrder, isolate, speak, t } from "../../src/helpers/text.helper.ts";



await loadLanguage("en");

const ENGLISH = getSpoken();

afterEach(() => {
  speak(ENGLISH);
});

describe("t", () => {
  it("should say a text in the language that is spoken, with its gaps filled", () => {
    speak({ language: "de", texts: { ...ENGLISH.texts, "common.addName": "{name} dazu" } as unknown as TTexts });

    expect(t("common.addName", { name: "Box" })).toBe("Box dazu");
  });

  it("should fail for a text there is not", () => {
    speak({ language: "de", texts: {} as unknown as TTexts });

    expect(() => t("common.addName", { name: "Box" })).toThrow("There is no text for common.addName");
  });
});

describe("loadLanguage", () => {
  it.each(LANGUAGES.map(({ id }) => id))("should speak %s once its file is loaded", async (language) => {
    await loadLanguage(language);

    expect(getLanguage()).toBe(language);
    expect(t("common.addName", { name: "Box" })).toContain("Box");
  });
});

describe("listWords", () => {
  it("should write one word alone, and nothing for none", () => {
    expect(listWords(["true"])).toBe("true");
    expect(listWords([])).toBe("");
  });

  it("should part more words by commas, with no comma before the last", () => {
    expect(listWords(["left", "right"], "or")).toBe("left or right");
    expect(listWords(["left", "center", "right"], "or")).toBe("left, center or right");
    expect(listWords(["left", "center", "right"])).toBe("left, center and right");
  });

  it("should link them the way the language does", async () => {
    await loadLanguage("fr");
    expect(listWords(["a", "b", "c"])).toBe("a, b et c");

    await loadLanguage("zh-CN");
    expect(listWords(["a", "b", "c"], "or")).toBe("a、b或c");
  });
});

describe("joinParts", () => {
  it("should tell things one behind the other, and leave out what is empty", () => {
    expect(joinParts(["Card", "", "locked"])).toBe("Card, locked");
    expect(joinParts([])).toBe("");
  });

  it("should part them by the comma of the language, and keep each to itself where it runs to the left", async () => {
    await loadLanguage("zh-CN");
    expect(joinParts(["a", "b"])).toBe("a，b");

    await loadLanguage("ar");
    expect(joinParts(["a", "b"])).toBe("\u2068a\u2069، \u2068b\u2069");
  });
});

describe("what stands in a text that runs to the left", () => {
  it("should have marks around it there alone", async () => {
    expect([inOrder("640 × 448"), isolate("Box")]).toEqual(["640 × 448", "Box"]);

    await loadLanguage("fa");
    expect([inOrder("640 × 448"), isolate("Box")]).toEqual(["\u2066640 × 448\u2069", "\u2068Box\u2069"]);
  });
});

describe("formatWhole", () => {
  it("should part the thousands the way the language does", async () => {
    expect(formatWhole(20000)).toBe("20,000");

    await loadLanguage("de");
    expect(formatWhole(20000)).toBe("20.000");
  });

  it.each(["ar", "fa", "th"] as const)("should keep the digits the game has in %s", async (language) => {
    await loadLanguage(language);

    expect(formatWhole(20000).replaceAll(/\D/g, "")).toBe("20000");
    expect(getNumberRules()).toBe(`${language}-u-nu-latn`);
  });
});
