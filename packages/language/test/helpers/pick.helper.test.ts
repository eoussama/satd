import { describe, expect, it } from "vitest";

import { LANGUAGES } from "../../src/consts/language.const.ts";
import { isLanguage, pickLanguage } from "../../src/helpers/pick.helper.ts";



describe("isLanguage", () => {
  it("should be every language there is, and nothing else", () => {
    expect(LANGUAGES.every(({ id }) => isLanguage(id))).toBe(true);
    expect(["pt", "xx", "", null, undefined, 3].some(isLanguage)).toBe(false);
  });
});

describe("pickLanguage", () => {
  it.each([
    [["fr-CA", "en"], "fr"],
    [["nl-NL", "de-AT", "en"], "de"],
    [["pt-PT"], "pt-BR"],
    [["pt-br"], "pt-BR"],
    [["zh-TW"], "zh-CN"],
    [["zh-Hans-SG"], "zh-CN"],
    [["sr-Cyrl-RS"], "sr-Latn"],
    [["hr-HR"], "bs"],
    [["ar-MA"], "ar"],
  ])("should pick what is nearest to %j", (wanted, language) => {
    expect(pickLanguage(wanted)).toBe(language);
  });

  it("should be English where none of them is spoken, or nothing is asked for", () => {
    expect(pickLanguage(["nl", "ja-JP"])).toBe("en");
    expect(pickLanguage([])).toBe("en");
  });
});
