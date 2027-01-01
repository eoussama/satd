import type { ISheetTip } from "../types/sheet.type.ts";

import { SHEET_PROPERTIES } from "@satd/dsl";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { WRITTEN_SHEET } from "../../test/sheet.ts";
import { SHEET_HINTS } from "../consts/sheet-hint.const.ts";
import { describeProperty, findRuleAt, findTip, formatHeld } from "./hint.helper.ts";
import { readSheet } from "./reading.helper.ts";



describe("what is said of the words of the text", () => {
  const reading = readSheet(WRITTEN_SHEET);
  const tell = (find: string, by: number = 1): ISheetTip | null => findTip(reading, WRITTEN_SHEET.indexOf(find) + by);

  it("should be said of every property, in a line", () => {
    for (const { name } of SHEET_PROPERTIES) {
      expect(SHEET_HINTS[name].means, name).toMatch(/^\S.*\.$/);
      expect(SHEET_HINTS[name].takes, name).not.toBe("");
    }
  });

  it("should tell a property, what it takes and what it means, and where it stands", () => {
    const start = WRITTEN_SHEET.indexOf("letter-size");

    expect(tell("letter-size")).toEqual({ start, end: start + 11, title: "letter-size: x y", text: SHEET_HINTS["letter-size"].means });
  });

  it("should tell what the text size means for the very TextDraw", () => {
    expect(tell("text-size")?.text).toMatch(/^x: right edge\. .* y: click height\. /);
    expect(tell("text-size: 120")?.text).toMatch(/^x: width\. .* y: height\. /);
    expect(describeProperty("text-size", createTextDraw({ id: "a", name: "a", alignment: EAlignment.CENTER, font: EFont.MENU }))).toMatch(/^x: click height\./);
    expect(describeProperty("text-size")).toBe(SHEET_HINTS["text-size"].means);
  });

  it("should tell what a named value holds, where it is used and where it is defined", () => {
    expect(tell("$gold;")?.title).toBe("$gold: #F2C14EFF");
    expect(tell("$row:")?.title).toBe("$row: 18");
    expect(tell("$broken")?.title).toBe("$broken: nothing");
    expect(formatHeld({ kind: "text", value: "a\"b" })).toBe("\"a\\\"b\"");
    expect(formatHeld({ kind: "word", value: "left" })).toBe("left");
  });

  it("should tell a color of a palette, where it is used and in its palette, and nothing of a name that two of them have", () => {
    const source = "$own: 1;\n@palette \"Los Santos\" {\n  $gold: #F2C14E;\n  $own: red;\n  $bad: #1;\n}\n@palette Shop { $gold: red; }\na { color: $Shop.gold; box-color: $gold; shadow: $own; background-color: $bad; }\n";
    const say = (find: string): string | undefined => findTip(readSheet(source), source.indexOf(find) + 1)?.title;

    expect(findTip(readSheet(source), source.indexOf("$gold: #F2") + 1)).toMatchObject({ title: "$gold: #F2C14EFF", text: "A color of Los Santos. What is given it by this name changes with it." });
    expect(say("$gold: red")).toBe("$gold: #FF0000FF");
    expect(say("$Shop.gold")).toBe("$Shop.gold: #FF0000FF");
    expect(say("$gold; shadow")).toBeUndefined();
    expect(say("$own: red")).toBe("$own: #FF0000FF");
    expect(say("$own; back")).toBe("$own: 1");
    expect(say("$bad; }")).toBe("$bad: nothing");
  });

  it("should tell the words that start with an at sign", () => {
    expect(tell("@group panel")?.title).toBe("@group a name, if any, and a block");
    expect(tell("@name")?.text).toBe("What the document is called.");
  });

  it("should tell a setting of a prefab where it is defined and where it is taken, with what it is called", () => {
    const source = "@settings {\n  $c2: #FF0000 \"Colour of the lid\";\n  $stock: 80 0 100;\n}\n$c2: 1;\na { color: $c2; shadow: $stock; }";
    const text = (name: string): string => `The setting ${name} of this prefab. Each copy can have its own, and has this one until then.`;

    expect(findTip(readSheet(source), source.indexOf("$c2") + 1)).toMatchObject({ title: "$c2: #FF0000FF", text: text("Colour of the lid") });
    expect(findTip(readSheet(source), source.indexOf("shadow: $stock") + 9)).toMatchObject({ title: "$stock: 80", text: text("Stock") });
    expect(findTip(readSheet(source), 3)?.title).toBe("@settings a block");
  });

  it("should say nothing of anything else", () => {
    expect(tell("clock {")).toBeNull();
    expect(tell("colour")).toBeNull();
    expect(tell("$nothing")).toBeNull();
    expect(tell("// The bank")).toBeNull();
    expect(tell("577")).toBeNull();
    expect(findTip(readSheet(""), 0)).toBeNull();
  });
});

describe("the rule a place of the text is in", () => {
  it("should be told between its braces, with a letter that was typed since", () => {
    const reading = readSheet("a { } b { }");

    expect([2, 3, 4, 5, 9].map(offset => findRuleAt(reading, offset))).toEqual([-1, 0, 0, -1, 1]);
    expect(findRuleAt(reading, 5, 1)).toBe(0);
    expect(findRuleAt(readSheet("a {"), 3)).toBe(0);
  });
});
