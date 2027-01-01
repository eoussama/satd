import type { ISetting } from "@satd/model";

import { describe, expect, it } from "vitest";

import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { editSheet } from "../../src/helpers/edit.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";
import { writeSheetPalettes } from "../../src/helpers/write-palette.helper.ts";
import { writeSheetSettingsBlock } from "../../src/helpers/write-setting.helper.ts";



/**
 * @description
 * A text with settings, as a person writes one
 */
const SOURCE = `@name "Card";

@palette Shop {
  $gold: #F2C14E;
}

@settings {
  // what it says
  $name: "Pistol"; // big
  $accent: $gold;
  $lid: 0xFF0000FF "Colour of the lid";

  $stock: 80 0 100;
}

$top: ($stock + 1);

@group card {
  color: $accent;   // all of it

  card_name { text: $name; position: 5 $top; }
  card_bar { text: "a"; box-color: $lid; background-color: $accent 128; }
}
`;

/**
 * @description
 * Give a text other settings
 *
 * @param source - The text
 * @param change - Makes the settings of those it has
 * @returns The text after that, which says them
 */
function write(source: string, change: (settings: ReadonlyArray<ISetting>) => ReadonlyArray<ISetting>): string {
  const { document, outline } = parseSheet(source);
  const settings = change(document.settings ?? []);
  const changes = writeSheetSettingsBlock(source, outline, document.settings ?? [], { settings });
  const written = applySheetChanges(source, changes);

  expect(parseSheet(written).document.settings ?? []).toEqual(settings);
  expect(changes).toEqual(changes.toSorted((first, second) => first.start - second.start));

  return written;
}

/**
 * @description
 * Change one setting
 *
 * @param id - Its id
 * @param change - What is other about it
 * @returns The change of all of them
 */
const set = (id: string, change: Partial<ISetting>) => (settings: ReadonlyArray<ISetting>): ReadonlyArray<ISetting> => settings.map(setting => setting.id === id ? { ...setting, ...change } : setting);

const LAMP: ISetting = { id: "lamp", name: "Lamp", kind: "color", value: 0x00FF00FF };

describe("a change of the settings of a prefab in a text", () => {
  it("should be nothing where nothing of them is another", () => {
    expect(write(SOURCE, settings => settings)).toBe(SOURCE);
  });

  it("should be the value where it stands, as it was written", () => {
    expect(write(SOURCE, set("name", { value: "Rifle" }))).toBe(SOURCE.replace("\"Pistol\"", "\"Rifle\""));
    expect(write(SOURCE, set("lid", { value: 0x00FF00FF }))).toBe(SOURCE.replace("0xFF0000FF", "0x00FF00FF"));
    expect(write(SOURCE, set("accent", { value: 0xF2C14E80, named: { palette: "Shop", color: "gold", alpha: 0x80 } }))).toBe(SOURCE.replace("$accent: $gold;", "$accent: $gold 128;"));
    expect(write(SOURCE.replace("$accent: $gold;", "$accent: $gold 128;"), settings => settings.map(({ named, ...setting }) => setting.id === "accent" ? { ...setting, value: 5 } : { ...setting, ...named === undefined ? null : { named } }))).toBe(SOURCE.replace("$accent: $gold;", "$accent: #00000005;"));
  });

  it("should be the whole line where what it is called or its limits are others", () => {
    expect(write(SOURCE, set("stock", { max: 50, value: 50 }))).toBe(SOURCE.replace("$stock: 80 0 100;", "$stock: 50 0 50;"));
    expect(write(SOURCE, set("accent", { name: "Main color" }))).toBe(SOURCE.replace("$accent: $gold;", "$accent: $gold \"Main color\";"));
    expect(write(SOURCE, set("lid", { name: "Lid" }))).toBe(SOURCE.replace("$lid: 0xFF0000FF \"Colour of the lid\";", "$lid: #FF0000FF;"));
  });

  it("should put a new one behind the one before it, and the first above everything or under what names the document", () => {
    expect(write(SOURCE, settings => [...settings, LAMP])).toBe(SOURCE.replace("$stock: 80 0 100;\n", "$stock: 80 0 100;\n  $lamp: #00FF00FF;\n"));
    expect(write(SOURCE, settings => [LAMP, ...settings])).toBe(SOURCE.replace("  // what it says\n", "  $lamp: #00FF00FF;\n  // what it says\n"));
    expect(write("a { }\n", () => [LAMP])).toBe("@settings {\n  $lamp: #00FF00FF;\n}\n\na { }\n");
    expect(write("@name \"b\";\na { }\n", () => [LAMP])).toBe("@name \"b\";\n\n@settings {\n  $lamp: #00FF00FF;\n}\n\na { }\n");
    expect(write("@palette Shop {\n\t$gold: #F2C14E;\n}\n\na { }\n", () => [LAMP])).toBe("@palette Shop {\n\t$gold: #F2C14E;\n}\n\n@settings {\n\t$lamp: #00FF00FF;\n}\n\na { }\n");
    expect(write("@settings { }\n\na { }\n", () => [LAMP])).toBe("@settings { $lamp: #00FF00FF; }\n\na { }\n");
  });

  it("should put them in another order, each with the comment behind it", () => {
    expect(write(SOURCE, settings => [settings[1]!, settings[0]!, ...settings.slice(2)])).toBe(SOURCE.replace("  $name: \"Pistol\"; // big\n  $accent: $gold;\n", "  $accent: $gold;\n  $name: \"Pistol\"; // big\n"));
  });

  it("should take one out with its line, and have what was written with its name be what it was", () => {
    expect(write(SOURCE, settings => settings.filter(({ id }) => id !== "accent"))).toBe(SOURCE
      .replace("  $accent: $gold;\n", "")
      .replace("color: $accent;   // all", "color: $gold;   // all")
      .replace("$accent 128", "$gold 128"));
    expect(write(SOURCE, settings => settings.filter(({ id }) => id !== "stock"))).toBe(SOURCE.replace("  $stock: 80 0 100;\n", "").replace("($stock + 1)", "81"));
    expect(write(SOURCE, settings => settings.filter(({ id }) => id !== "name"))).toBe(SOURCE.replace("  // what it says\n  $name: \"Pistol\"; // big\n", "  // what it says\n").replace("text: $name;", "text: \"Pistol\";"));
  });

  it("should take the block out with the last of them", () => {
    expect(write("@settings {\n  $lamp: #00FF00;\n}\n\na { color: $lamp; }\n", () => [])).toBe("a { color: #00FF00FF; }\n");
  });

  it("should have what is written with a name that a new one takes go on to be what it was", () => {
    const source = "@palette Shop {\n  $gold: #F2C14E;\n}\n\n$size: 5;\n\na { color: $gold; shadow: $size; alignment: center; }\n";

    expect(write(source, () => [{ ...LAMP, id: "gold", name: "Gold" }, { id: "size", name: "Size", kind: "number", value: 8 }])).toBe("@palette Shop {\n  $gold: #F2C14E;\n}\n\n@settings {\n  $gold: #00FF00FF;\n  $size: 8;\n}\n\n$size: 5;\n\na { color: $Shop.gold; shadow: 5; alignment: center; }\n");
  });

  it("should have the id of one again whose name was typed over, and what it is called then behind its value", () => {
    const source = SOURCE.replaceAll("$accent", "$main_color");
    const { document, outline } = parseSheet(source);
    const settings = document.settings!.map(setting => setting.id === "main_color" ? { ...setting, id: "accent" } : setting);

    expect(applySheetChanges(source, writeSheetSettingsBlock(source, outline, settings, { settings }))).toBe(SOURCE.replace("$accent: $gold;", "$accent: $gold \"Main color\";"));
  });

  it("should leave one the document never had, and mend one that cannot be read", () => {
    const source = "@settings {\n  $lamp: #00FF;\n  $loose: 5;\n}\n\na { }\n";
    const { outline } = parseSheet(source);

    expect(applySheetChanges(source, writeSheetSettingsBlock(source, outline, [], { settings: [LAMP] }))).toBe(source.replace("$lamp: #00FF;", "$lamp: #00FF00FF;"));
    expect(writeSheetSettingsBlock(source, outline, [], {})).toEqual([]);
  });

  it("should go along with the palettes, whose colors a setting and a copy can follow", () => {
    const source = `${SOURCE}\n@group b {\n  prefab: "B" "b";\n  prefab-settings: "ink" $gold 20;\n\n  c { part: "c"; }\n}\n`;
    const { document } = parseSheet(source);
    const palettes = document.palettes.map(palette => ({ ...palette, colors: palette.colors.map(color => ({ ...color, name: "amber" })) }));
    const [, edited] = editSheet(source, [{ kind: "palettes", palettes }]);

    expect(edited?.reprinted).toBe(false);
    expect(edited?.source).toBe(source.replaceAll("$gold", "$amber"));

    const [, gone] = editSheet(source, [{ kind: "palettes", palettes: [] }]);

    expect(gone?.reprinted).toBe(false);
    expect(gone?.source).toContain("$accent: #F2C14EFF;");
    expect(gone?.source).toContain("prefab-settings: \"ink\" #F2C14E14;");
  });

  it("should leave the name of one that has an alpha of its own where it is taken, whatever becomes of the color it follows", () => {
    const source = "@palette Shop {\n  $gold: #F2C14E;\n}\n\n@settings {\n  $half: $gold 128;\n}\n\n@group Bar {\n  piece: bar 1;\n  piece-place: 0 0 100 10;\n  piece-screen: 1920 1080;\n  piece-settings: \"color\" $half \"full\" 50;\n\n  a { part: \"bar_back\"; color: $half; }\n}\n";
    const [, gone] = editSheet(source, [{ kind: "palettes", palettes: [] }]);

    expect(gone?.reprinted).toBe(false);
    expect(gone?.source).toBe(source.replace("@palette Shop {\n  $gold: #F2C14E;\n}\n\n", "").replace("$gold 128", "#F2C14E80"));
  });

  it("should have a named value move into a palette that a setting follows with it", () => {
    const source = "$gold: #F2C14E;\n\n@settings {\n  $accent: $gold;\n}\n\na { color: $accent; }\n";
    const { document, outline } = parseSheet(source);
    const named = { palette: "shop", color: "gold" };
    const palettes = [{ id: "shop", name: "Shop", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }] }];
    const settings = document.settings?.map(setting => ({ ...setting, named }));
    const textdraws = document.textdraws.map(textdraw => ({ ...textdraw, named: { color: named } }));

    expect(applySheetChanges(source, writeSheetPalettes(source, outline, [], { groups: [], palettes, settings, textdraws }))).toBe("@palette Shop {\n  $gold: #F2C14E;\n}\n\n@settings {\n  $accent: $gold;\n}\n\na { color: $accent; }\n");
  });
});
