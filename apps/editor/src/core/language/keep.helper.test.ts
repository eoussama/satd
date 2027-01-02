import { afterEach, describe, expect, it, vi } from "vitest";

import { keepLanguage } from "./keep.helper.ts";



/**
 * @description
 * Have the browser tell of files the page has loaded
 *
 * @param names - Their addresses
 */
function loaded(...names: ReadonlyArray<string>): void {
  vi.spyOn(performance, "getEntriesByType").mockReturnValue(names.map(name => ({ name }) as PerformanceEntry));
}

describe("keepLanguage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should ask for the file of the language the page loaded, once, and for nothing else", async () => {
    const asked = vi.fn().mockResolvedValue(new Response());

    vi.stubGlobal("fetch", asked);
    loaded("https://satd.test/assets/index-abcdefgh.js", "https://satd.test/assets/texts-pt-BR-abcdefgh.js", "https://satd.test/assets/texts-pt-BR-abcdefgh.js", "https://satd.test/favicon.svg");
    await keepLanguage();

    expect(asked.mock.calls).toEqual([["https://satd.test/assets/texts-pt-BR-abcdefgh.js"]]);
  });

  it("should ask for nothing where the editor speaks English, which the worker keeps in any case", async () => {
    const asked = vi.fn().mockResolvedValue(new Response());

    vi.stubGlobal("fetch", asked);
    loaded("https://satd.test/assets/texts-en-abcdefgh.js");
    await keepLanguage();

    expect(asked).not.toHaveBeenCalled();
  });

  it("should find it in an editor that lies in a folder", async () => {
    const asked = vi.fn().mockResolvedValue(new Response());

    vi.stubGlobal("fetch", asked);
    loaded("https://satd.test/satd/assets/texts-fr-abcdefgh.js");
    await keepLanguage();

    expect(asked).toHaveBeenCalledOnce();
  });

  it("should not fail where it cannot be had", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    loaded("https://satd.test/assets/texts-fr-abcdefgh.js");

    await expect(keepLanguage()).resolves.toBeUndefined();
  });
});
