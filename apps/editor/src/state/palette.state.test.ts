import type { IPalette } from "@satd/model";

import { afterEach, describe, expect, it, vi } from "vitest";

import { readKeptPalettes, writeKeptPalettes } from "../core/palette/storage.helper.ts";
import { keepPalettes, makePalette, regild, SHOP } from "../test/palettes.ts";
import { usePaletteStore } from "./palette.state.ts";



const BANK = makePalette("bank", { navy: 1 });

/**
 * @description
 * List the palettes of the store
 *
 * @returns Their ids, in their order
 */
function ids(): Array<string> {
  return usePaletteStore.getState().palettes.map(({ id }) => id);
}

/**
 * @description
 * Have another window change what the browser keeps
 *
 * @param change - Makes the palettes it keeps then
 */
function elsewhere(change: (palettes: ReadonlyArray<IPalette>) => ReadonlyArray<IPalette>): void {
  writeKeptPalettes(change(readKeptPalettes() ?? []));
}

describe("the store of the palettes", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should have none until some are made, and keep each in the browser in the order they were made", () => {
    expect(ids()).toEqual([]);

    keepPalettes(SHOP, BANK);

    expect(ids()).toEqual(["shop", "bank"]);
    expect(readKeptPalettes()).toEqual([SHOP, BANK]);
    expect(usePaletteStore.getState().isKept).toBe(true);
  });

  it("should have one in the place of what it was, take one out, and put it back where it stood", () => {
    const { put } = usePaletteStore.getState();

    keepPalettes(SHOP, BANK);
    put("shop", regild(1));

    expect(usePaletteStore.getState().palettes).toEqual([regild(1), BANK]);

    put("shop", null);

    expect(readKeptPalettes()).toEqual([BANK]);

    put("shop", SHOP, 0);

    expect(ids()).toEqual(["shop", "bank"]);
  });

  it("should change the one it is about, whatever another window did to the others meanwhile", () => {
    keepPalettes(SHOP, BANK);
    elsewhere(palettes => [...palettes.filter(({ id }) => id !== "bank"), makePalette("night", {})]);
    usePaletteStore.getState().put("shop", regild(1));

    expect(readKeptPalettes()).toEqual([regild(1), makePalette("night", {})]);
    expect(ids()).toEqual(["shop", "night"]);
  });

  it("should tell what another window changed, once", () => {
    keepPalettes(SHOP, BANK);
    elsewhere(() => [makePalette("night", {}), regild(1)]);

    expect(usePaletteStore.getState().follow()).toEqual([
      { before: BANK, after: null, index: 1 },
      { before: null, after: makePalette("night", {}), index: 0 },
      { before: SHOP, after: regild(1), index: 1 },
    ]);
    expect(usePaletteStore.getState().follow()).toEqual([]);
    expect(ids()).toEqual(["night", "shop"]);
  });

  it("should take a storage that was cleared for nothing that was taken out, and keep all of it again", () => {
    keepPalettes(SHOP, BANK);
    localStorage.clear();

    expect(usePaletteStore.getState().follow()).toEqual([]);
    expect(ids()).toEqual(["shop", "bank"]);

    elsewhere(() => [makePalette("night", {})]);
    usePaletteStore.getState().keep();

    expect(readKeptPalettes()?.map(({ id }) => id)).toEqual(["night", "shop", "bank"]);

    localStorage.clear();
    usePaletteStore.getState().put("bank", null);

    expect(readKeptPalettes()).toEqual([makePalette("night", {}), SHOP]);
  });

  it("should have them for as long as the window is open in a browser that keeps nothing", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      },
    });

    keepPalettes(SHOP);
    usePaletteStore.getState().put("shop", regild(1));
    keepPalettes(BANK);

    expect(usePaletteStore.getState()).toMatchObject({ palettes: [regild(1), BANK], isKept: false });
    expect(readKeptPalettes()).toBeNull();
    expect(usePaletteStore.getState().follow()).toEqual([]);

    // Once there is room again it has all of them.
    vi.unstubAllGlobals();
    usePaletteStore.getState().put("bank", null);

    expect(readKeptPalettes()).toEqual([regild(1)]);
    expect(usePaletteStore.getState().isKept).toBe(true);
  });

  it("should show one while it is dragged with nothing of it kept", () => {
    keepPalettes(SHOP);
    usePaletteStore.getState().show(regild(1));

    expect(usePaletteStore.getState().palettes).toEqual([regild(1)]);
    expect(readKeptPalettes()).toEqual([SHOP]);
  });
});
