import type { ISheetPalette } from "@satd/dsl";
import type { IPalette } from "@satd/model";

import { parseSheet } from "@satd/dsl";
import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { follow, keepPalettes, makePalette, SHOP } from "../../test/palettes.ts";
import { createLink, isSaidPalettes, loseColors, matchPalettes, pairNames, pairPalettes } from "./palettes.helper.ts";



/**
 * @description
 * Read the palettes of a text
 *
 * @param source - The text
 * @returns The palettes as they stand in it
 */
function read(source: string): ReadonlyArray<ISheetPalette> {
  return parseSheet(source).outline.palettes;
}

/**
 * @description
 * The palette of the tests as a text says it
 */
const WRITTEN = "@palette \"Los Santos\" { $gold: #F2C14E; $ink: #10141F; }\n";

describe("pairing names", () => {
  it("should find each by its name, wherever it stands", () => {
    expect(pairNames(["a", "b", "c"], ["c", "a", "b"])).toEqual([2, 0, 1]);
    expect(pairNames(["a", "a"], ["a", "a", "a"])).toEqual([0, 1, -1]);
  });

  it("should find one that is left over on each side at the same place as the same one", () => {
    expect(pairNames(["a", "b", "c"], ["a", "x", "c"])).toEqual([0, 1, 2]);
    expect(pairNames(["a", "b"], ["x", "y"])).toEqual([0, 1]);
    expect(pairNames(["a"], ["x"])).toEqual([0]);
  });

  it("should take one that stands where nothing is missing for a new one", () => {
    expect(pairNames(["a", "b"], ["x", "a", "b"])).toEqual([-1, 0, 1]);
    expect(pairNames(["a", "b"], ["a", "x", "b"])).toEqual([0, -1, 1]);
    expect(pairNames(["a", "b"], ["a", "b", "x", "y"])).toEqual([0, 1, -1, -1]);
    expect(pairNames(["a", "b"], ["b", "x"])).toEqual([1, -1]);
    expect(pairNames([], ["x"])).toEqual([-1]);
  });
});

describe("the palettes a text says", () => {
  it("should be the very ones the document has where nothing of them is another", () => {
    expect(pairPalettes(read(WRITTEN), [SHOP])[0]).toBe(SHOP);
  });

  it("should keep their ids, and those of their colors, under other names and values", () => {
    expect(pairPalettes(read("@palette Bank { $amber: #111; $ink: #10141F; $mint: red; }"), [SHOP])).toEqual([
      { id: "shop", name: "Bank", colors: [{ id: "gold", name: "amber", color: 0x111111FF }, { id: "ink", name: "ink", color: 0x10141FFF }, { id: "mint", name: "mint", color: 0xFF0000FF }] },
    ]);
  });

  it("should be others under other names in a text that was not typed over the one there was, but for a color that is the very same", () => {
    const isTypedOver = false;
    const [bank] = pairPalettes(read("@palette Bank { $gold: #F2C14E; $ink: #10141F; }"), [SHOP], { isTypedOver });
    const [shop] = pairPalettes(read("@palette \"Los Santos\" { $amber: #F2C14E; $blue: #00F; }"), [SHOP], { isTypedOver });

    expect(bank?.id).not.toBe("shop");
    expect(shop).toEqual({ id: "shop", name: "Los Santos", colors: [{ id: "gold", name: "amber", color: 0xF2C14EFF }, { id: "blue", name: "blue", color: 0x0000FFFF }] });
  });

  it("should find a color in capitals or not", () => {
    expect(pairPalettes(read("@palette \"Los Santos\" { $ink: #10141F; $Gold: #F2C14E; }"), [SHOP])[0]?.colors.map(({ id, name }) => [id, name])).toEqual([["ink", "ink"], ["gold", "Gold"]]);
  });

  it("should not give a new color the id of one that has another name by now", () => {
    const renamed: IPalette = { ...SHOP, colors: [{ id: "gold", name: "amber", color: 1 }, { id: "ink", name: "ink", color: 2 }] };

    expect(pairPalettes(read("@palette \"Los Santos\" { $amber: #000; $ink: #000; $gold: #000; }"), [renamed])[0]?.colors.map(({ id }) => id)).toEqual(["gold", "ink", "gold#2"]);
  });

  it("should have a color whose line cannot be read be what it was, and leave one out that was not there", () => {
    expect(pairPalettes(read("@palette \"Los Santos\" { $gold: #12; $ink: #10141F; $new: #12; }"), [SHOP])[0]).toBe(SHOP);
  });

  it("should be what the typing took off a moment ago, with what is new about it", () => {
    const [palette] = pairPalettes(read(WRITTEN.replace("$ink", "$mint")), [], { lost: [SHOP] });

    expect(palette?.id).toBe("shop");
    expect(palette?.colors.map(({ id }) => id)).toEqual(["gold", "ink"]);
    expect(pairPalettes(read(WRITTEN), [{ ...SHOP, colors: [] }], { lost: [SHOP] })[0]?.colors).toEqual(SHOP.colors);
  });

  it("should be the browser's where that has the very same one, and new ones with ids of their own otherwise", () => {
    keepPalettes(SHOP);

    expect(pairPalettes(read(WRITTEN), [])[0]).toBe(SHOP);
    expect(pairPalettes(read(WRITTEN), [makePalette("other", { a: 1 })])[0]?.id).toBe("other");

    const [first, second] = pairPalettes(read(`${WRITTEN}${WRITTEN}`), []);
    const [another] = pairPalettes(read(WRITTEN.replace("#10141F", "#111")), []);

    expect(first).toBe(SHOP);
    expect(second?.id).toMatch(/^[\da-f]{12}$/);
    expect(another?.id).toMatch(/^[\da-f]{12}$/);
    expect(another?.colors[0]?.id).toBe("gold");
  });
});

describe("a text and the palettes of its document", () => {
  it("should be told to go together by their names and colors, whichever stands first", () => {
    const bank = makePalette("bank", { vault: 5 }, "Bank");
    const written = read(`@palette Bank { $vault: #00000005; }\n${WRITTEN}`);

    expect(matchPalettes(written, [SHOP, bank])).toEqual([bank, SHOP]);
    expect(isSaidPalettes(written, [SHOP, bank])).toBe(true);
    expect(isSaidPalettes(written, [SHOP])).toBe(false);
    expect(isSaidPalettes(read(WRITTEN), [SHOP, bank])).toBe(false);
    expect(isSaidPalettes(read(WRITTEN.replace("#F2C14E", "#111")), [SHOP])).toBe(false);
    expect(isSaidPalettes(read(WRITTEN.replace("#F2C14E", "#12")), [SHOP])).toBe(true);
    expect(isSaidPalettes(read(WRITTEN.replace("}", "$new: #12; }")), [SHOP])).toBe(true);
    expect(isSaidPalettes(read("@palette \"Los Santos\" { $ink: #10141F; $gold: #F2C14E; }"), [SHOP])).toBe(false);
  });

  it("should say what a color follows by the ids of the one and of the other", () => {
    const palette: IPalette = { id: "p4k9", name: "Los Santos", colors: [{ id: "c1", name: "gold", color: 0xF2C14EFF }] };
    const link = createLink(read(WRITTEN), [palette]);
    const said = createTextDraw({ id: "a", name: "a", named: { color: { palette: "Los Santos", color: "gold", alpha: 5 }, boxColor: { palette: "Los Santos", color: "ink" } } });
    const free = createTextDraw({ id: "a", name: "a" });

    expect(link.toDocument(said).named).toEqual({ color: { palette: "p4k9", color: "c1", alpha: 5 } });
    expect(link.toText(link.toDocument(said)).named).toEqual({ color: { palette: "Los Santos", color: "gold", alpha: 5 } });
    expect(link.toText({ ...free, named: { color: follow("gold") } })).toEqual(free);
    expect(link.toDocument(free)).toBe(free);
  });
});

describe("what the typing takes off the palettes", () => {
  it("should be remembered with all a palette had, until it is there again", () => {
    const [gold, ink] = SHOP.colors;
    const without = { ...SHOP, colors: [ink!] };
    const first = loseColors([], [SHOP], [without]);
    const second = loseColors(first, [without], []);

    expect(first).toEqual([{ ...SHOP, colors: [gold] }]);
    expect(second).toEqual([{ ...SHOP, colors: [ink, gold] }]);
    expect(loseColors(second, [], [SHOP])).toBe(second);
    expect(loseColors([], [SHOP], [SHOP])).toEqual([]);
  });
});
