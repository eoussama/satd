import type { IDocument, ISetting } from "@satd/model";

import { createDocument, createTextDraw, EFont, findSetting } from "@satd/model";
import { describe, expect, it } from "vitest";

import { editSheet } from "../../src/helpers/edit.helper.ts";
import { printSheet } from "../../src/helpers/print.helper.ts";
import { formatSheetSetting, isSameSheetSetting, letGoOfSettings } from "../../src/helpers/setting.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



const GOLD = { palette: "Shop", color: "gold" };

/**
 * @description
 * The card of a shop, as it is printed
 */
const CARD = `@name "Weapon card";

@palette Shop {
  $gold: #F2C14EFF;
  $stock: #FF0000FF;
}

@settings {
  $name: "Pistol";
  $accent: $gold;
  $stock: 80 0 100;
  $lid: $gold 128 "Colour of the lid";
}

card_name {
  text: $name;
}

card_price {
  text: "$1,200";
  color: $accent;
  box-color: $lid;
  background-color: $Shop.stock;
}

@group Bar {
  piece: bar 1;
  piece-place: 0 0 100 10;
  piece-screen: 1920 1080;
  piece-settings: "full" $stock "color" $accent "background" $gold "border" 1 "direction" "across";

  bar_back {
    part: "bar_back";
  }
}
`;

/**
 * @description
 * Read the settings of a text, and what is wrong with it
 *
 * @param lines - What stands in their block
 * @returns The settings and the messages
 */
function read(...lines: ReadonlyArray<string>): readonly [settings: ReadonlyArray<ISetting>, messages: ReadonlyArray<string>] {
  const { document, problems } = parseSheet(`@palette Shop {\n  $gold: #F2C14E;\n}\n@settings {\n${lines.join("\n")}\n}\n`);

  return [document.settings ?? [], problems.map(({ code, message }) => `${code}: ${message}`)];
}

/**
 * @description
 * Read the one TextDraw of a text under some settings
 *
 * @param rule - What stands in its rule
 * @returns The TextDraw, and what is wrong with the text
 */
function draw(rule: string): readonly [textdraw: IDocument["textdraws"][number], messages: ReadonlyArray<string>] {
  const { document, problems } = parseSheet(`@palette Shop {\n  $gold: #F2C14E;\n}\n@settings {\n  $accent: $gold;\n  $name: "Pistol";\n  $stock: 80 0 100;\n  $half;\n}\na { ${rule} }\n`);

  return [document.textdraws[0]!, problems.slice(1).map(({ code, message }) => `${code}: ${message}`)];
}

describe("the settings of a prefab in a text", () => {
  it("should be a block behind the palettes, whose names say who takes each", () => {
    const { document, problems } = parseSheet(CARD);

    expect(problems).toEqual([]);
    expect(document.settings).toEqual([
      { id: "name", name: "Name", kind: "text", value: "Pistol" },
      { id: "accent", name: "Accent", kind: "color", value: 0xF2C14EFF, named: GOLD },
      { id: "stock", name: "Stock", kind: "number", value: 80, min: 0, max: 100 },
      { id: "lid", name: "Colour of the lid", kind: "color", value: 0xF2C14E80, named: { ...GOLD, alpha: 0x80 } },
    ]);
    expect(document.textdraws.map(({ named, settings }) => [settings, named])).toEqual([
      [{ text: "name" }, undefined],
      [{ color: "accent", boxColor: "lid" }, { color: GOLD, boxColor: { ...GOLD, alpha: 0x80 }, backgroundColor: { palette: "Shop", color: "stock" } }],
      [undefined, undefined],
    ]);
    expect(document.groups[0]?.piece).toMatchObject({ values: { full: 80, color: 0xF2C14EFF }, settings: { full: "stock", color: "accent" }, named: { color: GOLD, background: GOLD } });
    expect(printSheet(document)).toBe(CARD);
  });

  it("should be in no text whose document has none", () => {
    expect(parseSheet("a { }").document).not.toHaveProperty("settings");
    expect(printSheet(createDocument({ name: "a" }))).toBe("@name \"a\";\n");
  });

  it("should take a color by its name, a sum and a setting above it, and the later of two of one name", () => {
    expect(read("$a: red;", "$b: (40 * 2) 0 (50 + 50);", "$c: $a \"Third\";", "$d: 5;")).toEqual([[
      { id: "a", name: "A", kind: "color", value: 0xFF0000FF },
      { id: "b", name: "B", kind: "number", value: 80, min: 0, max: 100 },
      { id: "c", name: "Third", kind: "color", value: 0xFF0000FF },
      { id: "d", name: "D", kind: "number", value: 5 },
    ], []]);
    expect(read("$a: 1;", "$b: 2;", "$a: 3;")).toEqual([[{ id: "b", name: "B", kind: "number", value: 2 }, { id: "a", name: "A", kind: "number", value: 3 }], ["duplicate-definition: $a is defined twice among the settings. The later definition counts."]]);
    expect(read("$a: 1;", "$a: #12;")[0]).toEqual([{ id: "a", name: "A", kind: "number", value: 1 }]);
  });

  it("should tell of what cannot be read, and read the rest", () => {
    expect(read("$a: pistol;")).toEqual([[], ["invalid-value: \"pistol\" is not a color."]]);
    expect(read("$a: 5 0;")).toEqual([[{ id: "a", name: "A", kind: "number", value: 5 }], ["wrong-value-count: A setting that is a number has both the least and the most it can be behind it, or neither."]]);
    expect(read("$a: \"Buy\" 5;")).toEqual([[{ id: "a", name: "A", kind: "text", value: "Buy" }], ["wrong-value-count: Behind a setting stands nothing but what it is called, as a text. What follows is not read."]]);
    expect(read("$a: #FFF 128;")).toEqual([[{ id: "a", name: "A", kind: "color", value: 0xFFFFFFFF }], ["wrong-value-count: Only a color of a palette takes an alpha of its own. Write it in the last two digits."]]);
    expect(read(`$${"a".repeat(40)}: 5;`)).toEqual([[], ["invalid-name: The name of a setting has 31 characters at most. This one was not read."]]);
    expect(read("$a.b: 5;")).toEqual([[], ["invalid-name: The name of a setting has no point in it. This one was not read."]]);
    expect(read("text: \"Buy\";")).toEqual([[], ["invalid-statement: Nothing stands in @settings but settings, each as $name: value; on a line. This line was skipped."]]);
  });

  it("should stand outside every block, have no name, and end before the first line that is none where it is not closed", () => {
    const messages = (source: string): ReadonlyArray<string> => parseSheet(source).problems.map(({ message }) => message);

    expect(messages("@group a {\n  @settings { $b: 5; }\n  c { }\n}")).toEqual(["@settings stands outside every block, and this is in one. Its block was skipped."]);
    expect(messages("@settings Card { $a: 5; }")).toEqual(["@settings has no name: a prefab has them once. What stands behind it is not read."]);
    expect(messages("@settings;")).toEqual(["The settings open with {, on the line of their @settings or first on a line after it. Its line was skipped."]);

    const { document, problems } = parseSheet("@settings {\n  $a: 5;\n\nb { shadow: $a; }\n");

    expect([document.settings?.length, document.textdraws[0]?.shadow]).toEqual([1, 5]);
    expect(problems.map(({ message }) => message)).toEqual(["The block of the settings is not closed. It was taken to end before \"b\", on line 4."]);
  });

  it("should be taken by what can have one alone, and be a plain value anywhere else", () => {
    expect(draw("color: $accent;")[0]).toMatchObject({ color: 0xF2C14EFF, named: { color: GOLD }, settings: { color: "accent" } });
    expect(draw("color: $accent 128;")[0]).toMatchObject({ color: 0xF2C14E80, named: { color: { ...GOLD, alpha: 0x80 } } });
    expect(draw("color: $accent 128;")[0]).not.toHaveProperty("settings");
    expect(draw("shadow: $stock; outline: ($stock - 79);")[0]).toMatchObject({ shadow: 80, outline: 1 });
    expect(draw("shadow: $stock;")[0]).not.toHaveProperty("settings");
    expect(draw("text: $name; font: 4;")[0]).toMatchObject({ text: "Pistol", font: EFont.SPRITE });
    expect(draw("text: $name; font: 4;")[0]).not.toHaveProperty("settings");
    expect(draw("text: $accent;")[1]).toEqual(["invalid-value: text takes a text between double quotes, and $accent is a color."]);
    expect(draw("color: $half;")[1].at(-1)).toMatch(/^unknown-variable/);
  });

  it("should be meant before a named value and before a color of a palette of the same name, and be taken through a named value and from a group", () => {
    const { document } = parseSheet("@palette Shop {\n  $gold: #F2C14E;\n}\n$gold: #000;\n@settings {\n  $gold: #FFF;\n}\n$title: $gold;\n@group g {\n  color: $gold;\n  a { box-color: $title; }\n  b { color: $Shop.gold; }\n}\n");

    expect(document.textdraws.map(({ boxColor, color, settings }) => [color, boxColor === 0xFFFFFFFF, settings])).toEqual([[0xFFFFFFFF, true, { color: "gold", boxColor: "gold" }], [0xF2C14EFF, false, undefined]]);
  });

  it("should be written by its id, with what it is called where that does not say it", () => {
    const plain: ISetting = { id: "text_color", name: "Text color", kind: "color", value: 0x10141FFF };

    expect(formatSheetSetting(plain, () => null)).toBe("$text_color: #10141FFF;");
    expect(formatSheetSetting({ ...plain, name: "Ink" }, () => null)).toBe("$text_color: #10141FFF \"Ink\";");
    expect(formatSheetSetting({ ...plain, named: GOLD }, () => "$gold")).toBe("$text_color: $gold;");
    expect([isSameSheetSetting(plain, { ...plain }), isSameSheetSetting(plain, { ...plain, named: GOLD }), isSameSheetSetting(plain, undefined)]).toEqual([true, false, false]);
  });

  it("should be let go of by what has another value, which is printed then", () => {
    const { document } = parseSheet("@settings {\n  $accent: #FF0000;\n}\na { color: $accent; }\nb { color: $accent; }\n");
    const other = { ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, color: 5 } : textdraw) };

    expect(letGoOfSettings(document)).toBe(document);
    expect(letGoOfSettings(other).textdraws.map(({ settings }) => settings)).toEqual([{ color: "accent" }, undefined]);
    expect(printSheet(other)).toBe("@settings {\n  $accent: #FF0000FF;\n}\n\na {\n  color: $accent;\n}\n\nb {\n  color: #00000005;\n}\n");
    expect(printSheet({ ...document, settings: [] })).toBe("a {\n  color: #FF0000FF;\n}\n\nb {\n  color: #FF0000FF;\n}\n");
  });

  it("should be taken and let go of by an edit of the canvas, where each stands", () => {
    const source = "@settings {\n  $accent: #FF0000; // the lid\n}\n\na { color: $accent; text: \"Buy\"; } // first\nb { color: #FF0000; }\n";
    const edit = (...edits: Parameters<typeof editSheet>[1]): string | undefined => {
      const [, edited] = editSheet(source, edits);

      expect(edited?.reprinted).toBe(false);

      return edited?.source;
    };

    expect(edit({ kind: "set", id: "b", fields: { settings: { color: "accent" } } })).toBe(source.replace("b { color: #FF0000; }", "b { color: $accent; }"));
    expect(edit({ kind: "set", id: "a", fields: { settings: {} } })).toBe(source.replace("a { color: $accent;", "a { color: #FF0000FF;"));
    expect(edit({ kind: "set", id: "a", fields: { color: 0x00FF00FF } })).toBe(source.replace("a { color: $accent;", "a { color: #00FF00FF;"));
    expect(edit({ kind: "remove", id: "a" }, { kind: "add", textdraw: createTextDraw({ id: "c", name: "c", color: 0xFF0000FF, settings: { color: "accent" } }), index: 1 })).toContain("c {\n  color: $accent;\n}");
  });
});

describe("what a copy was given for the settings of its prefab", () => {
  const COPY = "@group Card {\n  prefab: \"Card\" \"p1\";\n  prefab-version: 5;\n  prefab-place: 0 0;\n";
  const parse = (line: string): ReturnType<typeof parseSheet> => parseSheet(`@palette Shop {\n  $gold: #F2C14E;\n}\n${COPY}  ${line}\n\n  a {\n    part: "a";\n  }\n}\n`);

  it("should be one line of it, with a name and a value for each", () => {
    const line = "prefab-settings: \"accent\" #E5484DFF \"name\" \"Rifle\" \"stock\" 10 \"lid\" $gold \"edge\" $gold 128;";
    const { document, problems } = parse(line);

    expect(problems).toEqual([]);
    expect(document.groups[0]?.copy).toMatchObject({ values: { accent: 0xE5484DFF, name: "Rifle", stock: 10, lid: 0xF2C14EFF, edge: 0xF2C14E80 }, named: { lid: GOLD, edge: { ...GOLD, alpha: 0x80 } } });
    expect(printSheet(document)).toContain(`  ${line}\n`);
  });

  it("should be a color where the prefab says so, whatever number it is, and where nobody knows by how large it is", () => {
    const { document } = parse("prefab-settings: \"ink\" #000000FF \"stock\" 255 \"sky\" #FFFFFFFF;");

    expect(printSheet(document)).toContain("prefab-settings: \"ink\" 255 \"stock\" 255 \"sky\" #FFFFFFFF;");
    expect(printSheet(document, (prefab, setting) => prefab === "p1" && setting !== "stock")).toContain("prefab-settings: \"ink\" #000000FF \"stock\" 255 \"sky\" #FFFFFFFF;");
  });

  it("should be nothing where the line gives nothing, and tell of what it is not", () => {
    expect(parse("prefab-settings: \"accent\" ;").document.groups[0]?.copy).not.toHaveProperty("values");
    expect(parse("prefab-settings: \"accent\";").problems.map(({ message }) => message)).toEqual(["prefab-settings takes what each setting is set to after its name, and nothing follows the last."]);
    expect(parse("prefab-settings: accent 5;").problems.map(({ message }) => message)).toEqual(["prefab-settings takes the name of a setting of the prefab between double quotes and what the copy has for it after it, and accent is a word."]);
    expect(parse("prefab-settings: \"accent\" red \"lid\" word;").document.groups[0]?.copy).toMatchObject({ values: { accent: 0xFF0000FF } });
  });

  it("should be known to the whole of a document, whose settings are found by their ids", () => {
    expect(findSetting(parseSheet(CARD).document, "stock")?.max).toBe(100);
  });
});
