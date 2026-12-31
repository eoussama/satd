import type { IDocument, INamedColor, IPalette, IPaletteColor } from "@satd/model";

import type { ISheetEdited } from "../../src/types/edit.type.ts";

import { invariant } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { editSheet } from "../../src/helpers/edit.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";
import { insertSheetPalette, isSameSheetNames, orderSheetPalettes, renameSheetColors, writeSheetPalettes } from "../../src/helpers/write-palette.helper.ts";



/**
 * @description
 * A sheet with a palette, as a person writes one
 */
const SOURCE = `@name "Weapon shop";

@palette "Los Santos" {
  // the title
  $gold: #F2C14E; // warm
  $ink: 0x10141FFF;

  $steel: #2A3247;
}

$top: 34;

@group shop {
  color: $gold;   // all of it

  shop_title { position: 5 $top; }
  shop_back { box-color: $ink 224; color: $steel; }
}
`;

/**
 * @description
 * Give a sheet other palettes
 *
 * @param source - The text
 * @param change - Makes the palettes of those it has
 * @returns What came of it, which has to be written in place
 */
function repaint(source: string, change: (palettes: ReadonlyArray<IPalette>) => ReadonlyArray<IPalette>): ISheetEdited {
  const [error, edited] = editSheet(source, [{ kind: "palettes", palettes: change(parseSheet(source).document.palettes) }]);

  invariant(error === null, "the palettes can be written");
  expect(edited.reprinted).toBe(false);
  expect(applySheetChanges(source, edited.changes)).toBe(edited.source);

  return edited;
}

/**
 * @description
 * Change the colors of the first palette
 *
 * @param change - Makes the colors of those it has
 * @returns What changes the palettes of a sheet so
 */
function withColors(change: (colors: ReadonlyArray<IPaletteColor>) => ReadonlyArray<IPaletteColor>): (palettes: ReadonlyArray<IPalette>) => ReadonlyArray<IPalette> {
  return ([palette, ...others]) => palette === undefined ? others : [{ ...palette, colors: change(palette.colors) }, ...others];
}

/**
 * @description
 * Make a palette of names, whose colors are as good as any
 *
 * @param id - The id of the palette
 * @param name - Its name
 * @param names - The names of its colors
 * @returns The palette
 */
function toPalette(id: string, name: string, ...names: ReadonlyArray<string>): IPalette {
  return { id, name, colors: names.map(color => ({ id: color, name: color, color: 0x112233FF })) };
}

/**
 * @description
 * Bring a text to a document whose TextDraws follow palettes the text knows nothing of
 *
 * @param source - The text
 * @param palettes - The palettes
 * @param links - What the color of each TextDraw follows, in their order
 * @returns The text
 */
function adopt(source: string, palettes: ReadonlyArray<IPalette>, links: ReadonlyArray<INamedColor | undefined>): string {
  const { document, outline } = parseSheet(source);
  const textdraws: IDocument["textdraws"] = document.textdraws.map((textdraw, index) => links[index] === undefined ? textdraw : { ...textdraw, named: { color: links[index] } });

  return applySheetChanges(source, writeSheetPalettes(source, outline, outline.palettes.map(({ id }) => document.palettes.find(palette => palette.id === id) ?? null), { palettes: [...document.palettes, ...palettes], textdraws, groups: document.groups }));
}

describe("a palette that is changed", () => {
  it("should have a value replaced where it stands, as it was written, and nothing else", () => {
    const { changes, effects, source } = repaint(SOURCE, withColors(colors => colors.map(color => color.id === "gold" ? { ...color, color: 0xFF8800FF } : color.id === "ink" ? { ...color, color: 0x11 } : color)));

    expect(source).toBe(SOURCE.replace("#F2C14E", "#FF8800FF").replace("0x10141FFF", "0x00000011"));
    expect(changes).toHaveLength(2);
    expect(effects).toEqual([]);
  });

  it("should have the new name of a color wherever the old one stood, in what a group shares as well", () => {
    expect(repaint(SOURCE, withColors(colors => colors.map(color => ({ ...color, name: { gold: "amber", ink: "Ink" }[color.id] ?? color.name })))).source).toBe(SOURCE.replaceAll("$gold", "$amber").replaceAll("$ink", "$Ink"));
  });

  it("should have two names trade places", () => {
    const { source, sheet } = repaint(SOURCE, withColors(colors => colors.map(color => ({ ...color, name: { gold: "ink", ink: "gold" }[color.id] ?? color.name }))));

    expect(source).toBe(SOURCE.replaceAll("$gold", "$?").replaceAll("$ink", "$gold").replaceAll("$?", "$ink"));
    expect(sheet.document.textdraws.map(({ color }) => color)).toEqual(parseSheet(SOURCE).document.textdraws.map(({ color }) => color));
  });

  it("should have a line under the last one for a color that is new, and right behind the one before it for one between two", () => {
    const mint = { id: "m", name: "mint", color: 0x5FD3A1FF };

    expect(repaint(SOURCE, withColors(colors => [...colors, mint])).source).toBe(SOURCE.replace("$steel: #2A3247;\n", "$steel: #2A3247;\n  $mint: #5FD3A1FF;\n"));
    expect(repaint(SOURCE, withColors(([gold, ...colors]) => [gold!, mint, ...colors])).source).toBe(SOURCE.replace("// warm\n", "// warm\n  $mint: #5FD3A1FF;\n"));
    expect(repaint(SOURCE, withColors(colors => [mint, ...colors])).source).toBe(SOURCE.replace("  // the title", "  $mint: #5FD3A1FF;\n  // the title"));
  });

  it("should let a color go with its line, and leave its value where its name stood", () => {
    const { effects, sheet, source } = repaint(SOURCE, withColors(colors => colors.filter(({ id }) => id === "steel")));

    expect(source).toBe(SOURCE.replace("  $gold: #F2C14E; // warm\n  $ink: 0x10141FFF;\n", "").replace("$gold", "#F2C14EFF").replace("$ink 224", "#10141FE0"));
    expect(sheet.document.textdraws.map(({ named }) => named?.boxColor)).toEqual([undefined, undefined]);
    expect(effects).toEqual([]);
  });

  it("should trade the lines of colors that stand in another order, each with the comment behind it", () => {
    expect(repaint(SOURCE, withColors(colors => colors.toReversed())).source).toBe(SOURCE.replace("$gold: #F2C14E; // warm", "$?").replace("$steel: #2A3247;", "$gold: #F2C14E; // warm").replace("$?", "$steel: #2A3247;"));
  });

  it("should be called otherwise where only its name is another, with what is written with its word", () => {
    const source = "@palette \"Los Santos\" { $gold: red; }\n@palette Bank { $gold: blue; }\na { color: $Los_Santos.gold; box-color: $Bank.gold; }\n";

    expect(repaint(source, ([first, ...others]) => [{ ...first!, name: "3 shops" }, ...others]).source).toBe(source.replace("\"Los Santos\"", "\"3 shops\"").replace("$Los_Santos", "$_3_shops"));
    expect(repaint(source, ([first, second]) => [{ ...first!, name: "Bank" }, second!]).source).toBe(source.replace("\"Los Santos\"", "Bank").replace("$Bank.gold", "$Bank_2.gold").replace("$Los_Santos", "$Bank"));
  });

  it("should stay on one line where it is written on one", () => {
    const source = "@palette a { $x: red; $y: blue }\nb { color: $x; box-color: $y; }\n";

    expect(repaint(source, withColors(colors => [...colors, { id: "z", name: "z", color: 0xFF }])).source).toBe("@palette a { $x: red; $y: blue; $z: #000000FF; }\nb { color: $x; box-color: $y; }\n");
    expect(repaint(source, withColors(([, ...colors]) => [{ id: "z", name: "z", color: 0xFF }, ...colors])).source).toBe("@palette a { $z: #000000FF; $y: blue }\nb { color: #FF0000FF; box-color: $y; }\n");
    expect(repaint("@palette a { }\n", withColors(() => [{ id: "z", name: "z", color: 0xFF }])).source).toBe("@palette a { $z: #000000FF; }\n");
    expect(repaint("@palette a {\n}\n", withColors(() => [{ id: "z", name: "z", color: 0xFF }])).source).toBe("@palette a {\n  $z: #000000FF;\n}\n");
  });

  it("should end its lines and indent them as the sheet does", () => {
    expect(repaint("@palette a {\r\n\t$x: red;\r\n}\r\n", withColors(colors => [...colors, { id: "z", name: "z", color: 0xFF }])).source).toBe("@palette a {\r\n\t$x: red;\r\n\t$z: #000000FF;\r\n}\r\n");
  });

  it("should leave a line that cannot be read, and mend it where the color is given a value", () => {
    const source = "@palette a {\n  $x: #12;\n  $y: ;\n  $z: red;\n}\n";

    expect(repaint(source, withColors(colors => colors.map(color => ({ ...color, color: 5 })))).source).toBe(source.replace("red", "#00000005"));
    expect(repaint(source, withColors(colors => [{ id: "x", name: "x", color: 5 }, { id: "y", name: "y", color: 6 }, ...colors])).source).toBe("@palette a {\n  $x: #00000005;\n  $y: #00000006;\n  $z: red;\n}\n");
  });

  it("should have every definition of a color that has several go by its name, and the one that counts have its value", () => {
    const source = "@palette a {\n  $x: red;\n  $X: blue;\n}\nb { color: $x; box-color: $X; }\n";

    expect(repaint(source, withColors(([color]) => [{ ...color!, name: "y", color: 5 }])).source).toBe("@palette a {\n  $y: red;\n  $y: #00000005;\n}\nb { color: $y; box-color: $y; }\n");
  });

  it("should leave a color that is made of a name as that until it is another, and give it a value where the name goes", () => {
    const source = "$base: red;\n@palette a {\n  $x: $base;\n  $y: $x;\n}\n";

    expect(repaint(source, withColors(colors => colors.map(color => color.id === "y" ? { ...color, color: 5 } : color))).source).toBe(source.replace("$y: $x", "$y: #00000005"));
    expect(repaint(source, withColors(([, y]) => [y!])).source).toBe("$base: red;\n@palette a {\n  $y: #FF0000FF;\n}\n");
  });

  it("should have a color that is taken from another go on by the name that has, and stay what it is where that is another color", () => {
    const source = "// Mine\n@palette a {\n  $x: red;\n  $y: $x; // the same\n}\n\n$own: $x;\n@palette b { $z: $own; }\nc { color: $y; box-color: $own 5; background-color: $z; }\n";
    const change = (fields: Partial<IPaletteColor>): string => repaint(source, withColors(([x, ...others]) => [{ ...x!, ...fields }, ...others])).source;

    expect(change({ name: "amber" })).toBe(source.replaceAll("$x", "$amber"));
    expect(change({ color: 5 })).toBe(source.replace("red", "#00000005").replace("$y: $x", "$y: #FF0000FF").replace("$z: $own", "$z: #FF0000FF"));
    expect(change({ name: "amber", color: 5 })).toBe(source.replace("$x: red", "$amber: #00000005").replace("$y: $x", "$y: #FF0000FF").replace("$own: $x", "$own: $amber").replace("$z: $own", "$z: #FF0000FF"));
  });

  it("should give a color its value where the one it is taken from comes to stand under it", () => {
    expect(repaint("@palette a {\n  $x: red;\n  $y: $x;\n}\n", withColors(colors => colors.toReversed())).source).toBe("@palette a {\n  $y: #FF0000FF;\n  $x: red;\n}\n");
  });
});

describe("palettes that come and go", () => {
  it("should stand under the name of the document, with a blank line around each", () => {
    expect(repaint("@name \"n\";\n\na { }\n", () => [toPalette("p", "Shop", "x"), toPalette("q", "Los Santos")]).source).toBe("@name \"n\";\n\n@palette Shop {\n  $x: #112233FF;\n}\n\n@palette \"Los Santos\" {\n}\n\na { }\n");
    expect(repaint("@name \"n\"; // of the shop\n$pad: 8;\na { }\n", () => [toPalette("p", "Shop")]).source).toBe("@name \"n\"; // of the shop\n\n@palette Shop {\n}\n\n$pad: 8;\na { }\n");
    expect(repaint("@name \"n\";\n", () => [toPalette("p", "Shop")]).source).toBe("@name \"n\";\n\n@palette Shop {\n}\n");
  });

  it("should stand above everything where the document has no name, or is named further down", () => {
    expect(repaint("// a\na { }\n", () => [toPalette("p", "Shop")]).source).toBe("@palette Shop {\n}\n\n// a\na { }\n");
    expect(repaint("// The shop\n\na { }\n", () => [toPalette("p", "Shop")]).source).toBe("// The shop\n\n@palette Shop {\n}\n\na { }\n");
    expect(repaint("$pad: 8;\n@name \"n\";\n", () => [toPalette("p", "Shop")]).source).toBe("@palette Shop {\n}\n\n$pad: 8;\n@name \"n\";\n");
    expect(repaint("", () => [toPalette("p", "Shop")]).source).toBe("@palette Shop {\n}\n");
  });

  it("should stand behind the palette that is before it, and leave those there are in the order they are written", () => {
    const source = "@palette a { }\n\n@palette b { }\n\nc { }\n";

    expect(repaint(source, ([a, b]) => [a!, toPalette("p", "Shop"), b!]).source).toBe("@palette a { }\n\n@palette Shop {\n}\n\n@palette b { }\n\nc { }\n");
    expect(repaint(source, ([a, b]) => [b!, toPalette("p", "Shop"), a!]).source).toBe("@palette a { }\n\n@palette b { }\n\n@palette Shop {\n}\n\nc { }\n");
    expect(repaint(source, ([a, b]) => [b!, a!]).changes).toEqual([]);
  });

  it("should go with the block and the comment lines right above it, and leave the values", () => {
    const { source } = repaint(SOURCE.replace("@palette", "// The colors\n@palette"), () => []);

    expect(source).toBe("@name \"Weapon shop\";\n\n$top: 34;\n\n@group shop {\n  color: #F2C14EFF;   // all of it\n\n  shop_title { position: 5 $top; }\n  shop_back { box-color: #10141FE0; color: #2A3247FF; }\n}\n");
  });

  it("should have a name written with the word of its palette once another has it too, and leave that once it is alone again", () => {
    const both = repaint(SOURCE, ([palette]) => [palette!, toPalette("q", "Bank", "gold")]);

    expect(both.source).toBe(SOURCE.replace("#2A3247;\n}\n", "#2A3247;\n}\n\n@palette Bank {\n  $gold: #112233FF;\n}\n").replace("color: $gold", "color: $Los_Santos.gold"));
    expect(repaint(both.source, ([palette]) => [palette!]).source).toBe(SOURCE.replace("color: $gold", "color: $Los_Santos.gold"));
  });

  it("should write what a named value stands for with the name the color has, and its value where that is gone, for an alpha behind it as well", () => {
    const source = "@palette a { $x: red; }\n$t: $x;\nb { color: $t 128; box-color: $t; }\n";

    expect(repaint(source, withColors(([x]) => [{ ...x!, name: "y" }])).source).toBe("@palette a { $y: red; }\n$t: $y;\nb { color: $t 128; box-color: $t; }\n");
    expect(repaint(source, () => []).source).toBe("$t: #FF0000FF;\nb { color: #FF000080; box-color: $t; }\n");
  });

  it("should leave a named value of the text that has the name of a color, and write the color with its word", () => {
    const { sheet, source } = repaint("$gold: #FFF;\na { color: $gold; }\n", () => [toPalette("p", "Shop", "gold")]);

    expect(source).toBe("@palette Shop {\n  $gold: #112233FF;\n}\n\n$gold: #FFF;\na { color: $gold; }\n");
    expect(sheet.document.textdraws[0]).not.toHaveProperty("named");
  });
});

describe("a named value that moves into a palette", () => {
  const PLAIN = "@name \"Shop\";\n\n$gold: #F2C14E; // the title\n$top: 34;\n$dim: gray;\n\n@group shop {\n  title { color: $gold; }\n  price { color: $gold; position: 0 $top; }\n  hint { color: $dim; }\n}\n";
  const SHOP: IPalette = { id: "p", name: "Shop", colors: [{ id: "g", name: "gold", color: 0xF2C14EFF }, { id: "d", name: "dim", color: 0x808080FF }] };
  const [gold, dim] = [{ palette: "p", color: "g" }, { palette: "p", color: "d" }];

  it("should go with the comment behind it, as it is written, where all that is written with it follows the color", () => {
    const source = adopt(PLAIN, [SHOP], [gold, gold, dim]);

    expect(source).toBe("@name \"Shop\";\n\n@palette Shop {\n  $gold: #F2C14E; // the title\n  $dim: gray;\n}\n\n$top: 34;\n\n@group shop {\n  title { color: $gold; }\n  price { color: $gold; position: 0 $top; }\n  hint { color: $dim; }\n}\n");
    expect(parseSheet(source).problems).toEqual([]);
  });

  it("should stay where something that is written with it does not follow, where nothing is written with it, and where it is another color", () => {
    const own = "$gold: #F2C14E; // the title\n$top: 34;\n$dim: gray;\n";

    expect(adopt(PLAIN, [SHOP], [gold, undefined, dim])).toContain("  $gold: #F2C14EFF;\n  $dim: gray;\n}\n\n$gold: #F2C14E; // the title\n$top: 34;\n");
    expect(adopt("$gold: #F2C14E;\na { }\n", [SHOP], [])).toBe("@palette Shop {\n  $gold: #F2C14EFF;\n  $dim: #808080FF;\n}\n\n$gold: #F2C14E;\na { }\n");
    expect(adopt(PLAIN, [{ ...SHOP, colors: SHOP.colors.map(color => ({ ...color, color: 5 })) }], [gold, gold, dim])).toContain(own);
  });

  it("should take what another named value stands for along", () => {
    const source = "$gold: #F2C14E;\n$title: $gold;\na { color: $title; }\n";

    expect(adopt(source, [{ ...SHOP, colors: SHOP.colors.slice(0, 1) }], [gold])).toBe("@palette Shop {\n  $gold: #F2C14E;\n}\n\n$title: $gold;\na { color: $title; }\n");
    expect(adopt(source, [{ ...SHOP, colors: SHOP.colors.slice(0, 1) }], [undefined])).toContain("}\n\n$gold: #F2C14E;\n$title: $gold;\n");
  });

  it("should go into a palette there is once that has the color, and be written with its word where another has the name", () => {
    const source = "@palette a {\n  $x: red;\n}\n\n@palette b {\n  $gold: blue;\n}\n\n$gold: #F2C14E; // warm\nc { color: $gold; }\n";
    const { document, outline } = parseSheet(source);
    const palettes = document.palettes.map(palette => palette.id === "a" ? { ...palette, colors: [...palette.colors, { id: "g", name: "gold", color: 0xF2C14EFF }] } : palette);
    const changes = writeSheetPalettes(source, outline, document.palettes, { palettes, groups: [], textdraws: document.textdraws.map(textdraw => ({ ...textdraw, named: { color: { palette: "a", color: "g" } } })) });

    expect(applySheetChanges(source, changes)).toBe("@palette a {\n  $x: red;\n  $gold: #F2C14E; // warm\n}\n\n@palette b {\n  $gold: blue;\n}\n\nc { color: $a.gold; }\n");
  });
});

describe("what something ready-made is set to, as the palettes change", () => {
  const PIECE = "@palette Shop {\n  $gold: #F2C14E;\n  $ink: #10141F;\n}\n\n$card: $ink;\n\n@group Buy {\n  piece: button 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n  piece-settings: \"text-color\" $gold 128, \"color\" $card; // both\n\n  a {\n    part: \"button_fill\";\n  }\n}\n";
  const read = (source: string): unknown => parseSheet(source).document.groups[0]?.piece?.named;

  it("should be called as its colors are, and have the word of its palette in front where another one has the name", () => {
    expect(repaint(PIECE, withColors(colors => colors.map(color => ({ ...color, name: { gold: "amber" }[color.id] ?? color.name })))).source).toBe(PIECE.replaceAll("$gold", "$amber"));

    const { source } = repaint(PIECE, palettes => [...palettes, toPalette("b", "Bank", "gold")]);

    expect(source).toContain("piece-settings: \"text-color\" $Shop.gold 128, \"color\" $card; // both");
    expect(read(source)).toEqual(read(PIECE));
  });

  it("should be the values its colors had once those are gone, without an alpha behind them", () => {
    const { source } = repaint(PIECE, withColors(() => []));

    expect(source).toContain("$card: #10141FFF;");
    expect(source).toContain("piece-settings: \"text-color\" #F2C14E80, \"color\" $card; // both");
    expect([parseSheet(source).problems, read(source)]).toEqual([[], undefined]);
  });

  it("should have a say in whether a named value of the text moves into a palette that takes it", () => {
    const source = `$gold: #F2C14E;\n\n${PIECE.slice(PIECE.indexOf("@group")).replace("$gold 128", "$gold").replace("$card", "red")}\nb {\n  color: $gold;\n}\n`;
    const { document, outline } = parseSheet(source);
    const gold = { palette: "s", color: "gold" };
    const palettes = [{ id: "s", name: "Shop", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }] }];
    const [group] = document.groups;
    const write = (named?: Record<string, INamedColor>): string => applySheetChanges(source, writeSheetPalettes(source, outline, [], {
      palettes,
      textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, named: { color: gold } } : textdraw),
      groups: [{ ...group!, piece: { ...group!.piece!, ...named === undefined ? null : { named } } }],
    }));

    expect(write({ "text-color": gold })).toMatch(/^@palette Shop \{\n {2}\$gold: #F2C14E;\n\}\n\n@group/);
    expect(write()).toContain("}\n\n$gold: #F2C14E;\n");
  });
});

describe("the names and the order of palettes", () => {
  it("should tell where only values are others", () => {
    const [a, b] = [toPalette("p", "Shop", "x", "y"), toPalette("q", "Bank")];
    const painted = { ...a, colors: a.colors.map(color => ({ ...color, color: 5 })) };

    expect(isSameSheetNames([a, b], [b, painted])).toBe(true);
    expect(isSameSheetNames([a, null], [painted])).toBe(true);
    expect(isSameSheetNames([a], [a, b])).toBe(false);
    expect(isSameSheetNames([a], [{ ...a, name: "Store" }])).toBe(false);
    expect(isSameSheetNames([a], [{ ...a, colors: a.colors.toReversed() }])).toBe(false);
    expect(isSameSheetNames([a], [{ ...a, id: "r" }])).toBe(false);
  });

  it("should keep the order of the text, and put each new one behind the one before it", () => {
    const [a, b, c, d] = ["a", "b", "c", "d"].map(id => toPalette(id, id)) as [IPalette, IPalette, IPalette, IPalette];

    expect(orderSheetPalettes([b, a], [a, c, b, d]).map(({ id }) => id)).toEqual(["b", "d", "a", "c"]);
    expect(orderSheetPalettes([a], [c, d]).map(({ id }) => id)).toEqual(["c", "d"]);
    expect(orderSheetPalettes([a, b], [c, b]).map(({ id }) => id)).toEqual(["c", "b"]);
  });
});

describe("the edits beside a change of the palettes", () => {
  it("should go by the ids the palettes were given in the same call", () => {
    const [, edited] = editSheet("a { color: #FFF; }\n", [
      { kind: "palettes", palettes: [{ id: "p4k9", name: "Shop", colors: [{ id: "c1", name: "gold", color: 0xF2C14EFF }] }] },
      { kind: "set", id: "a", fields: { named: { color: { palette: "p4k9", color: "c1" }, boxColor: { palette: "p4k9", color: "c1", alpha: 0x80 } } } },
      { kind: "palettes", palettes: [{ id: "p4k9", name: "Bank", colors: [{ id: "c1", name: "amber", color: 0xF2C14EFF }] }] },
      { kind: "set", id: "a", fields: { named: { color: { palette: "p4k9", color: "c1" } } } },
    ]);

    expect(edited?.source).toBe("@palette Bank {\n  $amber: #F2C14EFF;\n}\n\na { color: $amber; box-color: #F2C14E80; }\n");
    expect(edited?.reprinted).toBe(false);
  });

  it("should write the number of a color that is given one by itself, and an alpha alone behind its name", () => {
    const source = "@palette a { $x: #112233; }\nb { color: $x; box-color: $x 5; }\n";
    const set = (fields: object): string | undefined => editSheet(source, [{ kind: "set", id: "b", fields }])[1]?.source.split("\n")[1];

    expect(set({ color: 0xFF })).toBe("b { color: #000000FF; box-color: $x 5; }");
    expect(set({ color: 0x11223380 })).toBe("b { color: $x 128; box-color: $x 5; }");
    expect(set({ boxColor: 0x112233FF })).toBe("b { color: $x; box-color: $x; }");
    expect(set({ boxColor: 0x11223309 })).toBe("b { color: $x; box-color: $x 9; }");
  });

  it("should tell of a named value that is let go of, and never of a color of a palette", () => {
    const source = "@palette a { $x: #112233; }\n$own: red;\nb { color: $x; box-color: $own; background-color: $own; }\n";
    const [, edited] = editSheet(source, [{ kind: "set", id: "b", fields: { color: 5, boxColor: 5, named: { backgroundColor: { palette: "a", color: "x" } } } }]);

    expect(edited?.source).toContain("b { color: #00000005; box-color: #00000005; background-color: $x; }");
    expect(edited?.effects).toEqual([{ kind: "detached", id: "b", property: "box-color" }]);
  });

  it("should have a rule say a color of its own where what its group shares follows another", () => {
    const source = "@palette a { $x: #112233; $y: #112233; }\n@group g {\n  color: $x;\n\n  b { }\n}\n";
    const set = (color: INamedColor | undefined, typed?: string): string | undefined => editSheet(typed ?? source, [{ kind: "set", id: "b", fields: { color: 0x112233FF, named: { color } } }], source)[1]?.source;

    // The number is the same, and what it follows is not.
    expect(set({ palette: "a", color: "y" })).toContain("b { color: $y; }");
    expect(set(undefined)).toContain("b { color: #112233FF; }");
    expect(set({ palette: "a", color: "x" }, set(undefined))).toBe(source);
  });

  it("should refuse palettes a sheet cannot hold", () => {
    const refuse = (...palettes: ReadonlyArray<IPalette>): string | undefined => editSheet("", [{ kind: "palettes", palettes }])[0]?.code;

    expect(refuse(toPalette("p", "a"), toPalette("p", "b"))).toBe("duplicate-id");
    expect(refuse(toPalette("p", "a", "x", "x"))).toBe("duplicate-id");
    expect(refuse({ id: "p", name: "a", colors: [{ id: "1", name: "x", color: 0 }, { id: "2", name: "X", color: 0 }] })).toBe("invalid-value");
    expect(refuse(toPalette("p", "a", "a b"))).toBe("invalid-value");
    expect(refuse({ id: "p", name: "a", colors: [{ id: "1", name: "x", color: -1 }] })).toBe("invalid-value");
    expect(refuse(...Array.from({ length: 65 }, (_, index) => toPalette(`p${index}`, "a")))).toBe("invalid-value");
    expect(refuse(toPalette("p", "a", "x"))).toBeUndefined();
  });
});

describe("renameSheetColors", () => {
  /**
   * @description
   * Rename in a text what is written with the names of its palettes, after some of those were given others by hand
   *
   * @param source - The text, with the names it has now
   * @param before - The palettes as the text had them, under the ids their names give
   * @param after - The same under the names they have now
   * @returns The text after that
   */
  const rename = (source: string, before: ReadonlyArray<IPalette>, after: ReadonlyArray<IPalette>): string => applySheetChanges(source, renameSheetColors(source, parseSheet(source).outline, before, after));

  it("should have what was written with a name go on under the one it was given, with the alpha and the comments behind it", () => {
    const before = [toPalette("p", "Shop", "gold", "ink")];
    const after = [{ ...before[0]!, colors: before[0]!.colors.map(color => color.name === "gold" ? { ...color, name: "amber" } : color) }];

    expect(rename("@palette Shop { $amber: #000000FF; $ink: #000000FF; }\na { color: $gold  5 ; /* its own */ box-color: $Shop.gold; background-color: $ink; }\n$own: $gold; // too\n", before, after)).toBe("@palette Shop { $amber: #000000FF; $ink: #000000FF; }\na { color: $amber  5 ; /* its own */ box-color: $amber; background-color: $ink; }\n$own: $amber; // too\n");
  });

  it("should put the word of a palette in front of a name that another has by now", () => {
    const before = [toPalette("p", "Shop", "gold"), toPalette("q", "Bank", "red")];
    const after = [before[0]!, { ...before[1]!, colors: [{ ...before[1]!.colors[0]!, name: "gold" }] }];

    expect(rename("@palette Shop { $gold: #000000FF; }\n@palette Bank { $gold: #000000FF; }\na { color: $gold; }\nb { color: $red; }\n", before, after)).toBe("@palette Shop { $gold: #000000FF; }\n@palette Bank { $gold: #000000FF; }\na { color: $Shop.gold; }\nb { color: $Bank.gold; }\n");
  });

  it("should leave the name of a color that is gone where it is, and a text nothing changes for as it is", () => {
    const before = [toPalette("p", "Shop", "gold", "ink")];
    const source = "@palette Shop { $ink: #000000FF; }\na { color: $gold; box-color: $ink; }\n";

    expect(rename(source, before, [{ ...before[0]!, colors: before[0]!.colors.slice(1) }])).toBe(source);
    expect(rename(source, before, before)).toBe(source);
  });
});

describe("insertSheetPalette", () => {
  const insert = (source: string): string => applySheetChanges(source, [insertSheetPalette(source, toPalette("p", "Shop", "gold"))]);
  const block = "@palette Shop {\n  $gold: #112233FF;\n}\n";

  it("should put it behind the last palette, under the name of the document, or above everything else", () => {
    expect(insert("")).toBe(block);
    expect(insert("a { }\n")).toBe(`${block}\na { }\n`);
    expect(insert("@name \"Bank\";\n\na { }\n")).toBe(`@name "Bank";\n\n${block}\na { }\n`);
    expect(insert("@palette x { $a: red; }\n\na { }\n")).toBe(`@palette x { $a: red; }\n\n${block}\na { }\n`);
  });

  it("should indent its lines as the text does", () => {
    expect(insert("a {\n\tshadow: 1;\n}\n")).toBe("@palette Shop {\n\t$gold: #112233FF;\n}\n\na {\n\tshadow: 1;\n}\n");
  });

  it("should end its lines as the text does", () => {
    expect(insert("@name \"Bank\";\r\n\r\na { }\r\n")).toBe(`@name "Bank";\n\n${block}\na { }\n`.replaceAll("\n", "\r\n"));
  });
});
