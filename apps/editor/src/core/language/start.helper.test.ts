import { getLanguage, getSpoken, speak } from "@satd/language";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { readLanguage, startLanguage } from "./start.helper.ts";



const ENGLISH = getSpoken();

/**
 * @description
 * Have the browser tell what its user reads
 *
 * @param languages - The tags, the one they like best first
 */
function reads(...languages: ReadonlyArray<string>): void {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

/**
 * @description
 * Keep a language as the one that was chosen
 *
 * @param language - What is kept
 */
function choose(language: unknown): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ editor: { language } }));
}

describe("the language the editor starts in", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    speak(ENGLISH);
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  });

  it("should be the one the browser asks for, as long as none was chosen", () => {
    reads("nl-BE", "fr-BE", "en");

    expect(readLanguage()).toBe("fr");

    choose(null);

    expect(readLanguage()).toBe("fr");
  });

  it("should be the one that was chosen, whatever the browser asks for", () => {
    reads("fr");
    choose("tr");

    expect(readLanguage()).toBe("tr");
  });

  it("should be that of the browser where what was kept is no language", () => {
    reads("it");
    choose("klingon");

    expect(readLanguage()).toBe("it");

    localStorage.setItem(SETTINGS_STORAGE_KEY, "{");

    expect(readLanguage()).toBe("it");
  });

  it("should be spoken, and told to the page with the way it runs", async () => {
    reads("ar-MA");
    await startLanguage();

    expect(getLanguage()).toBe("ar");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");

    choose("de");
    await startLanguage();

    expect(getLanguage()).toBe("de");
    expect(document.documentElement.dir).toBe("ltr");
  });
});
