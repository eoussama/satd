import type { IDocument } from "@satd/model";

import type { ISheetTyping } from "../types/sheet.type.ts";

import { findSetting, listTakers } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { nest } from "../../test/groups.ts";
import { follow, SHOP } from "../../test/palettes.ts";
import { editCopies, knowPrefabs } from "../../test/prefabs.ts";
import { editPrefabAlone, giveCopy, makeCard, onTextDraw, readGiven } from "../../test/settings.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { addSettingOn, dropSetting, letGoOn, listOwnTargets, renameSetting, shiftSetting, takeSettingOn } from "../prefab/setting.helper.ts";
import { changeTarget, toValue } from "../prefab/target.helper.ts";
import { findChange } from "./diff.helper.ts";
import { isSaid, toDocument } from "./document.helper.ts";
import { readSheet } from "./reading.helper.ts";
import { printText } from "./settings.helper.ts";
import { pickFromSheet, readCopied, settleSheet, typeSheet, watchSheet } from "./sync.helper.ts";



let stop: () => void = () => {};

/**
 * @description
 * Read the document of the project that is on
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Read the text, once it says the document
 *
 * @returns The text
 */
function text(): string {
  settleSheet();

  return useSheetStore.getState().said?.reading.source ?? "";
}

/**
 * @description
 * Read a part of the text from where something in it starts
 *
 * @param start - What it starts with
 * @param end - What it ends before
 * @returns The part
 */
function part(start: string, end: string): string {
  const source = text();
  const from = source.indexOf(start);

  return source.slice(from, source.indexOf(end, from + start.length));
}

/**
 * @description
 * Type something in the text in place of something it has
 *
 * @param before - What is replaced
 * @param after - What stands there then
 * @param leaves - Whether the caret goes to the first line after that
 */
function type(before: string, after: string, leaves: boolean = true): void {
  const now = useSheetStore.getState().draft?.source ?? text();
  const source = now.replace(before, () => after);
  const change = findChange(now, source)!;
  const caret = change.start + change.text.length;
  const how: ISheetTyping = { key: null, joins: true, from: caret, to: caret };

  typeSheet(source, change, how);
  vi.advanceTimersByTime(SHEET_PAUSE);

  if (leaves) {
    pickFromSheet(0, 0);
    vi.advanceTimersByTime(SHEET_PAUSE);
  }
}

/**
 * @description
 * Read what has the color of the accent of the card
 *
 * @returns The color of the price, of the bar and of the button
 */
function accents(): ReadonlyArray<number | undefined> {
  return ["price", "bar_fill", "button_fill"].map(id => read().textdraws.find(textdraw => textdraw.id === id)?.color);
}

const BLOCK = "@settings {\n  $name: \"Pistol\";\n  $price: \"$1,200\";\n  $accent: #F2C14EFF;\n  $stock: 80 0 100;\n  $corner: 0 0 224;\n}\n";

describe("the settings of a prefab in its text", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    editPrefabAlone(makeCard());
    stop = watchSheet();
    // A comment of the user's tells whether the text was printed anew.
    type("title {", "// Mine\ntitle {");
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("should stand in one block, with what takes each by its name", () => {
    expect(text()).toContain(BLOCK);
    expect(part("// Mine", "}")).toContain("  text: $name;\n");
    expect(part("price {", "}")).toMatch(/text: \$price;\n[\s\S]*color: \$accent;\n/);
    expect(text()).toMatch(/piece-settings: "full" \$stock "color" \$accent /);
    expect(text()).toMatch(/piece-settings: "text" "Buy" .*"color" \$accent "corner" \$corner;/);
    expect(isSaid(useSheetStore.getState().said!.reading, read())).toBe(true);
  });

  it("should go along with every change of them in the editor, with the comments where they were", () => {
    const target = (id: string): ReturnType<typeof listOwnTargets>[number] => listOwnTargets(read()).find(({ setting }) => setting.id === id)!;
    const color = [onTextDraw("title", "color")];

    changeTarget(target("accent"), toValue(0xFF0000FF));
    changeTarget(target("name"), toValue("Rifle"));
    expect(text()).toContain("  $name: \"Rifle\";\n  $price: \"$1,200\";\n  $accent: #FF0000FF;\n");

    renameSetting(findSetting(read(), "accent")!, "Main color");
    expect(text()).toContain("  $accent: #FF0000FF \"Main color\";\n");

    shiftSetting(findSetting(read(), "price")!, -1);
    expect(text()).toContain("@settings {\n  $price: \"$1,200\";\n  $name: \"Rifle\";\n");

    addSettingOn(color, "Letters");
    expect(text()).toContain("  $letters: #E1E1E1FF;\n}");
    expect(part("// Mine", "}")).toContain("  color: $letters;\n");

    takeSettingOn(color, findSetting(read(), "accent")!);
    expect(part("// Mine", "}")).toContain("  color: $accent;\n");
    expect(text()).not.toContain("$letters");

    letGoOn(color, findSetting(read(), "accent")!);
    expect(part("// Mine", "}")).toContain("  color: #FF0000FF;\n");

    dropSetting(findSetting(read(), "accent")!);
    expect(text()).not.toContain("$accent");
    expect(part("price {", "}")).toContain("  color: #FF0000FF;\n");
    expect(text()).toContain("// Mine\n");

    for (const { id } of read().settings ?? []) {
      dropSetting(findSetting(read(), id)!);
    }

    expect(text()).not.toMatch(/@settings|\$(?:name|price|stock|corner)/);
    expect(text()).toContain("// Mine\n");
  });

  it("should be given what is typed over once the caret has left the line, with everything that takes it", () => {
    type("$accent: #F2C14EFF", "$accent: #FF0000FF", false);
    expect(accents()).toEqual([0xF2C14EFF, 0xF2C14EFF, 0xF2C14EFF]);

    pickFromSheet(0, 0);
    expect(accents()).toEqual([0xFF0000FF, 0xFF0000FF, 0xFF0000FF]);
    expect(useDocumentStore.getState().history.past).toHaveLength(2);

    type("$stock: 80 0 100", "$stock: 250 0 100");
    expect(findSetting(read(), "stock")?.value).toBe(100);
    expect(read().groups.find(({ id }) => id === "bar")?.piece?.values.full).toBe(100);
    expect(text()).toContain("  $stock: 100 0 100;\n");

    type("$name: \"Pistol\"", "$name: \"Kni\"");
    expect(read().textdraws.find(({ id }) => id === "title")?.text).toBe("Kni");

    type("$accent: #FF0000FF", "$accent: #FF00");
    expect(accents()[0]).toBe(0xFFFF0000);
    type("$accent: #FF00", "$accent: #FF00F");
    expect([accents()[0], findSetting(read(), "accent")?.value]).toEqual([0xFFFF0000, 0xFFFF0000]);
    expect(text()).toContain("// Mine\n");
  });

  it("should keep the id of one whose name is typed over, which the copies go by, and call it that", () => {
    type("$accent: #F2C14EFF;", "$main_color: #00FF00FF;");

    expect(findSetting(read(), "accent")).toMatchObject({ id: "accent", name: "Main color", value: 0x00FF00FF });
    expect(accents()).toEqual([0x00FF00FF, 0x00FF00FF, 0x00FF00FF]);
    expect(text()).toContain("  $accent: #00FF00FF \"Main color\";\n");
    expect(text()).not.toContain("$main_color");
    expect(text()).toContain("// Mine\n");
  });

  it("should be made in the text alone, and be there for the document once something takes it", () => {
    type("  $corner: 0 0 224;\n", "  $corner: 0 0 224;\n  $letters: #00FF00FF;\n");
    expect(findSetting(read(), "letters")).toBeUndefined();
    expect(text()).toContain("  $letters: #00FF00FF;\n");

    type("// Mine\ntitle {\n", "// Mine\ntitle {\n  color: $letters;\n");
    expect(findSetting(read(), "letters")).toEqual({ id: "letters", name: "Letters", kind: "color", value: 0x00FF00FF });
    expect(read().textdraws.find(({ id }) => id === "title")).toMatchObject({ color: 0x00FF00FF, settings: { color: "letters" } });

    type("  color: $letters;\n", "");
    expect(findSetting(read(), "letters")).toBeUndefined();
    expect(text()).toContain("  $letters: #00FF00FF;\n");
  });

  it("should be let go of by what is given another value in its rule, and be taken by a part of something ready-made as its own", () => {
    type("  color: $accent;", "  color: #112233FF;");
    expect(read().textdraws.find(({ id }) => id === "price")).toMatchObject({ color: 0x112233FF, settings: { text: "price" } });
    expect(findSetting(read(), "accent")?.value).toBe(0xF2C14EFF);

    type("\"color\" $accent \"corner\"", "\"color\" #445566FF \"corner\"");
    expect(read().groups.find(({ id }) => id === "button")?.piece).toMatchObject({ values: { color: 0x445566FF }, settings: { corner: "corner" } });
    expect(listTakers(read()).filter(({ setting }) => setting === "accent").map(({ id }) => id)).toEqual(["bar"]);
  });

  it("should follow a color of a palette, which is written with its name", () => {
    usePaletteStore.setState({ palettes: [SHOP] });
    type("@settings {", "@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n\n@settings {");
    type("$accent: #F2C14EFF;", "$accent: $gold;");

    expect(findSetting(read(), "accent")?.named).toEqual(follow("gold"));
    expect(read().textdraws.find(({ id }) => id === "price")?.named).toEqual({ color: follow("gold") });

    type("$gold: #F2C14EFF", "$gold: #00FF00FF");
    expect(accents()).toEqual([0x00FF00FF, 0x00FF00FF, 0x00FF00FF]);
    expect(findSetting(read(), "accent")).toMatchObject({ value: 0x00FF00FF, named: follow("gold") });
    expect(text()).toContain("  $accent: $gold;\n");
    expect(text()).toContain("// Mine\n");
  });

  it("should give both back with an undo", () => {
    const before = text();

    type("$accent: #F2C14EFF", "$accent: #FF0000FF");
    useDocumentStore.getState().undo();

    expect(text()).toBe(before);
    expect(accents()[0]).toBe(0xF2C14EFF);
  });
});

describe("the settings of a prefab in the text of a project", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    knowPrefabs(makeCard());
    useProjectStore.setState({ prefab: null });
    editCopies(nest("a"), makeCard(), 0);
    stop = watchSheet();
    type("a {", "// Mine\na {");
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("should be what a copy was given, in one line of it, with a color as one whatever number it is", () => {
    expect(text()).not.toContain("prefab-settings");

    giveCopy("Card", "accent", 0x000000FF);
    giveCopy("Card", "stock", 10);
    giveCopy("Card", "name", "Rifle");
    expect(text()).toContain("  prefab-settings: \"name\" \"Rifle\" \"accent\" #000000FF \"stock\" 10;\n");

    giveCopy("Card", "accent", null);
    giveCopy("Card", "stock", null);
    giveCopy("Card", "name", null);
    expect(text()).not.toContain("prefab-settings");
    expect(text()).toContain("// Mine\n");
  });

  it("should lay the copy out anew with what is typed over, once the caret has left the line", () => {
    giveCopy("Card", "accent", 0xFF0000FF);
    type("\"accent\" #FF0000FF", "\"accent\" #00FF00FF", false);
    expect(readGiven("Card", "accent")).toBe(0xFF0000FF);

    pickFromSheet(0, 0);
    expect(readGiven("Card", "accent")).toBe(0x00FF00FF);
    expect(read().textdraws.filter(({ name }) => ["price", "bar_fill", "button_fill"].includes(name)).map(({ color, own }) => [color, own])).toEqual([[0x00FF00FF, undefined], [0x00FF00FF, undefined], [0x00FF00FF, undefined]]);

    type("\"accent\" #00FF00FF;", "\"accent\" #00FF00FF \"name\" \"Rifle\";");
    expect(read().textdraws.find(({ name }) => name === "title")?.text).toBe("Rifle");
    expect(text()).toContain("    text: \"Rifle\";\n");

    type("\"name\" \"Rifle\"", "\"name\" ");
    expect([readGiven("Card", "name"), readGiven("Card", "accent")]).toEqual(["Rifle", 0x00FF00FF]);
    expect(text()).toContain("// Mine\n");
  });

  it("should be plain named values where they stand in a block of their own, which stays where it is", () => {
    const block = "@settings {\n  $letters: #00FF00FF;\n}\n\n";

    type("// Mine\na {", `${block}// Mine\na {\n  color: $letters;`);
    expect(read()).not.toHaveProperty("settings");
    expect(read().textdraws.find(({ id }) => id === "a")).toMatchObject({ color: 0x00FF00FF });
    expect(read().textdraws.find(({ id }) => id === "a")).not.toHaveProperty("settings");
    expect(text()).toContain(block);

    type("$letters: #00FF00FF", "$letters: #FF0000FF", false);
    expect(read().textdraws.find(({ id }) => id === "a")?.color).toBe(0xFF0000FF);
    expect(isSaid(useSheetStore.getState().said!.reading, read())).toBe(true);
    expect(text()).toContain("  color: $letters;\n");
  });

  it("should be left behind by the text of a prefab that is pasted here, or made a project of", () => {
    const source = printText(makeCard().document);
    const pasted = readCopied(source);

    expect(pasted?.textdraws.every(({ settings }) => settings === undefined)).toBe(true);
    expect(pasted?.groups.every(({ piece }) => piece?.settings === undefined)).toBe(true);
    expect(toDocument(readSheet(source), "x")[0]).not.toHaveProperty("settings");
    expect(toDocument(readSheet(source), "x", null, [], { isPrefab: true })[0].settings?.map(({ id }) => id)).toEqual(["name", "price", "accent", "stock", "corner"]);
  });
});
