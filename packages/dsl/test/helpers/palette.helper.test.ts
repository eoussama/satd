import type { IPalette } from "@satd/model";

import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createSheetNamer, formatSheetNamed, listPaletteWords, listSheetColors, nameSheetPalettes, toPaletteWord } from "../../src/helpers/palette.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



/**
 * @description
 * Make a palette whose colors have ids of their own
 *
 * @param id - The id of the palette
 * @param name - Its name
 * @param colors - The names of its colors
 * @returns The palette
 */
function toPalette(id: string, name: string, ...colors: ReadonlyArray<string>): IPalette {
  return { id, name, colors: colors.map(color => ({ id: `id-${color}`, name: color, color: 0xFF })) };
}

describe("toPaletteWord", () => {
  it("should leave a word as it is, and have an underscore for whatever is none", () => {
    expect(toPaletteWord("Shop")).toBe("Shop");
    expect(toPaletteWord("Los Santos")).toBe("Los_Santos");
    expect(toPaletteWord("Los-Santos (2)")).toBe("Los_Santos_2_");
    expect(toPaletteWord(" Café ")).toBe("Cafe");
  });

  it("should have one more in front of a digit", () => {
    expect(toPaletteWord("3rd")).toBe("_3rd");
  });

  it("should have a word for a name nothing is left of", () => {
    expect(["", " ", "夜", "_", "!?"].map(toPaletteWord)).toEqual(["palette", "palette", "palette", "palette", "palette"]);
  });
});

describe("listPaletteWords", () => {
  it("should put a number behind the word of the second palette that comes to the same", () => {
    expect(listPaletteWords(["Shop", "Los Santos", "Shop", "Los-Santos", "Shop"])).toEqual(["Shop", "Los_Santos", "Shop_2", "Los_Santos_2", "Shop_3"]);
  });

  it("should give no two palettes one word, whatever they are called", () => {
    expect(listPaletteWords(["Shop", "Shop", "Shop 2"])).toEqual(["Shop", "Shop_2", "Shop_2_2"]);
    expect(listPaletteWords(["Shop 2", "Shop", "Shop"])).toEqual(["Shop_2", "Shop", "Shop_3"]);
  });

  it("should tell words apart by their capitals, as a text does", () => {
    expect(listPaletteWords(["Shop", "shop"])).toEqual(["Shop", "shop"]);
  });
});

describe("createSheetNamer", () => {
  const palettes = [toPalette("p1", "Shop", "gold", "ink"), toPalette("p2", "Los Santos", "gold", "Ink")];

  it("should write a name alone where nothing else has it, and with the word of its palette otherwise", () => {
    const namer = createSheetNamer(palettes);

    expect(namer({ palette: "p1", color: "id-ink" })).toBe("$ink");
    expect(namer({ palette: "p2", color: "id-Ink" })).toBe("$Ink");
    expect(namer({ palette: "p1", color: "id-gold" })).toBe("$Shop.gold");
    expect(namer({ palette: "p2", color: "id-gold" })).toBe("$Los_Santos.gold");
  });

  it("should leave a name to the text that defines it itself", () => {
    expect(createSheetNamer(palettes, new Set(["$ink"]))({ palette: "p1", color: "id-ink" })).toBe("$Shop.ink");
  });

  it("should give nothing for a color no palette has", () => {
    expect(createSheetNamer(palettes)({ palette: "p1", color: "ink" })).toBeNull();
    expect(createSheetNamer(palettes)({ palette: "p3", color: "id-ink" })).toBeNull();
    expect(formatSheetNamed(createSheetNamer(palettes), { palette: "p3", color: "id-ink", alpha: 5 })).toBeNull();
  });

  it("should write an alpha of its own behind the name", () => {
    expect(formatSheetNamed(createSheetNamer(palettes), { palette: "p1", color: "id-ink", alpha: 0 })).toBe("$ink 0");
    expect(formatSheetNamed(createSheetNamer(palettes), { palette: "p1", color: "id-ink" })).toBe("$ink");
  });
});

describe("nameSheetPalettes", () => {
  it("should give palettes, colors and what follows them the ids the names give", () => {
    const palettes = [toPalette("p1", "Shop", "gold"), toPalette("p2", "Shop", "gold")];
    const textdraws = [createTextDraw({ id: "a", name: "a", color: 0xFF, boxColor: 5, named: { color: { palette: "p2", color: "id-gold" }, boxColor: { palette: "p1", color: "id-gold", alpha: 5 } } }), createTextDraw({ id: "b", name: "b" })];
    const named = nameSheetPalettes(createDocument({ name: "", palettes, textdraws }));

    expect(named.palettes).toEqual([{ id: "Shop", name: "Shop", colors: [{ id: "gold", name: "gold", color: 0xFF }] }, { id: "Shop#2", name: "Shop", colors: [{ id: "gold", name: "gold", color: 0xFF }] }]);
    expect(named.textdraws[0]?.named).toEqual({ color: { palette: "Shop#2", color: "gold" }, boxColor: { palette: "Shop", color: "gold", alpha: 5 } });
    expect(named.textdraws[1]).toBe(textdraws[1]);
  });

  it("should leave out what follows a color no palette has", () => {
    const textdraw = { ...createTextDraw({ id: "a", name: "a" }), named: { color: { palette: "p2", color: "x" } } };

    expect(nameSheetPalettes(createDocument({ name: "", palettes: [toPalette("p1", "Shop")], textdraws: [textdraw] })).textdraws).toEqual([createTextDraw({ id: "a", name: "a" })]);
  });

  it("should give a document with no palette as it is", () => {
    const document = createDocument({ name: "", textdraws: [createTextDraw({ id: "a", name: "a" })] });

    expect(nameSheetPalettes(document)).toBe(document);
  });
});

describe("listSheetColors", () => {
  /**
   * @description
   * List the colors of the first palette of a text
   *
   * @param source - What stands between its braces
   * @returns Each with its color, and with how many definitions it has
   */
  const list = (source: string): Array<readonly [name: string, color: unknown, count: number]> => parseSheet(`@palette Shop { ${source} }`).outline.palettes.flatMap(listSheetColors).map(({ color, definitions, name }) => [name, color, definitions.length]);

  it("should give each color once, in the order of the text, as the last definition that can be read has it", () => {
    expect(list("$gold: red; $ink: #000; $Gold: blue; $gold: #12;")).toEqual([["ink", 0xFF, 1], ["Gold", 0x0000FFFF, 3]]);
  });

  it("should give one that cannot be read with no color, and no name a color cannot have", () => {
    expect(list("$gold: #12; $ink:; $a_name_that_is_much_too_long_for_a_color: red;")).toEqual([["gold", null, 1], ["ink", null, 1]]);
  });
});
