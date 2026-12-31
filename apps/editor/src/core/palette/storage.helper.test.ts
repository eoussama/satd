import { describe, expect, it, vi } from "vitest";

import { makePalette, SHOP } from "../../test/palettes.ts";
import { PALETTES_STORAGE_KEY } from "../consts/storage.const.ts";
import { parsePalettes, readKeptPalettes, writeKeptPalettes } from "./storage.helper.ts";



describe("the palettes the browser keeps", () => {
  it("should be read as they were written", () => {
    expect(writeKeptPalettes([SHOP, makePalette("b", {})])).toBe(true);
    expect(readKeptPalettes()).toEqual([SHOP, makePalette("b", {})]);
    expect(JSON.parse(localStorage.getItem(PALETTES_STORAGE_KEY)!)).toMatchObject({ version: 1, palettes: [{ id: "shop", name: "Los Santos" }, { id: "b" }] });
  });

  it("should be told from none at all", () => {
    expect(readKeptPalettes()).toBeNull();

    writeKeptPalettes([]);

    expect(readKeptPalettes()).toEqual([]);
  });

  it("should leave out what is no palette, and the second of an id", () => {
    expect(parsePalettes({ version: 1, palettes: [4, SHOP, { ...SHOP, name: "Other" }, { id: "x" }, null] })).toEqual([SHOP]);
    expect([null, 4, [], {}, { version: 1 }, { version: 1, palettes: {} }, { version: 2, palettes: [SHOP] }, { palettes: [SHOP] }].map(parsePalettes)).toEqual([null, null, null, null, null, null, null, null]);
  });

  it("should not be written over what a newer version of the editor keeps", () => {
    const newer = JSON.stringify({ version: 2, palettes: "other" });

    localStorage.setItem(PALETTES_STORAGE_KEY, newer);

    expect(writeKeptPalettes([SHOP])).toBe(false);
    expect(localStorage.getItem(PALETTES_STORAGE_KEY)).toBe(newer);
  });

  it("should say so where the browser takes nothing", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      },
    });

    expect(writeKeptPalettes([SHOP])).toBe(false);

    vi.unstubAllGlobals();
  });
});
