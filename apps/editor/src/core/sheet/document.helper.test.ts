import type { IDocument } from "@satd/model";

import type { ISheetSaid } from "../types/sheet.type.ts";

import { createDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { adoptPalettes, isSaid, pairRules, toDocument } from "./document.helper.ts";
import { readSheet } from "./reading.helper.ts";



/**
 * @description
 * Read a text, and make the document it says
 *
 * @param source - The text
 * @returns What it says, and the document
 */
function say(source: string): ISheetSaid {
  const reading = readSheet(source);

  return { reading, document: toDocument(reading, "Untitled")[0] };
}

/**
 * @description
 * Make the document a text says after another text
 *
 * @param before - The text before
 * @param after - The text after
 * @returns The document
 */
function follow(before: string, after: string): IDocument {
  return toDocument(readSheet(after), "Untitled", say(before))[0];
}

describe("which rule each rule was", () => {
  const pair = (before: string, after: string): Array<number> => pairRules(readSheet(before).rules, readSheet(after).rules);

  it("should be told by what comes before the change and after it", () => {
    expect(pair("a { } b { } c { }", "a { } x { } b { } c { }")).toEqual([0, -1, 1, 2]);
    expect(pair("a { } b { } c { }", "a { } c { }")).toEqual([0, 2]);
  });

  it("should be the one of another name where one is renamed, though the ids of others move up", () => {
    expect(pair("row { } row { }", "roe { } row { }")).toEqual([0, 1]);
    expect(pair("row { } row { }", "row { } roe { }")).toEqual([0, 1]);
  });

  it("should follow a rule that is put elsewhere", () => {
    expect(pair("a { } b { } c { }", "c { } a { } b { }")).toEqual([2, 0, 1]);
  });

  it("should tell a rule by the id it writes", () => {
    expect(pair("a { id: \"x\"; } b { }", "b { } c { id: \"x\"; }")).toEqual([1, 0]);
  });
});

describe("the document a text says", () => {
  it("should have what the text says, under the name it is given unless the text has one", () => {
    expect(say("a { shadow: 1; }").document).toMatchObject({ name: "Untitled", textdraws: [{ id: "a", shadow: 1 }] });
    expect(say("@name \"Bank\"; a { }").document.name).toBe("Bank");
  });

  it("should keep a value while what is written for it cannot be read", () => {
    const [textdraw] = follow("a { position: 320 120; color: red; }", "a { position: 32; color: #F2; }").textdraws;

    expect(textdraw).toMatchObject({ position: { x: 32, y: 120 }, color: 0xFF0000FF });
  });

  it("should keep it for all it is shared with, whether it is shared, named or where a group is", () => {
    const source = "$gold: gold;\n@group {\n  origin: 100 50;\n  color: $gold;\n  a { }\n  b { position: 5 5; }\n}\n";
    const { document } = say(source);

    expect(follow(source, source.replace(": gold", ": #F2")).textdraws).toEqual(document.textdraws);
    expect(follow(source, source.replace(": $gold", ": ")).textdraws).toEqual(document.textdraws);
    expect(follow(source, source.replace("100 50", "100 ")).textdraws).toEqual(document.textdraws);
    expect(follow(source, source.replace("  color: $gold;\n", "")).textdraws[0]?.color).toBe(0xE1E1E1FF);
  });

  it("should go on keeping it through what is typed next, and let go of it with the line", () => {
    const first = say("a { color: red; } b { }");
    const [reading, next] = [readSheet("a { color: #F2; } b { }"), readSheet("a { color: #F2; } b { shadow: 3; }")];
    const second = { reading, document: toDocument(reading, "", first)[0] };
    const third = { reading: next, document: toDocument(next, "", second)[0] };

    expect(second.document.textdraws[0]?.color).toBe(0xFF0000FF);
    expect(third.document.textdraws[0]).toEqual(second.document.textdraws[0]);
    expect(toDocument(readSheet("a { } b { shadow: 3; }"), "", third)[0].textdraws[0]?.color).toBe(0xE1E1E1FF);
  });

  it("should have the very TextDraws it had where nothing of them changed", () => {
    const before = say("a { } b { }");
    const [after] = toDocument(readSheet("a { } // note\nb { shadow: 1; }"), "Untitled", before);

    expect(after.textdraws[0]).toBe(before.document.textdraws[0]);
    expect(after.textdraws[1]).not.toBe(before.document.textdraws[1]);
  });
});

describe("the palettes of the document a text says", () => {
  const PAINTED = "@palette \"Los Santos\" { $gold: #F2C14E; $ink: #10141F; }\na { color: $gold; box-color: $ink 5; }\nb { color: $gold; }\n";

  it("should keep their ids through what is typed, and give what follows a color the value it has now", () => {
    const before = say(PAINTED);
    const [palette] = before.document.palettes;
    const [next] = toDocument(readSheet(PAINTED.replace("#F2C14E", "red")), "Untitled", before);

    expect(next.palettes).toEqual([{ ...palette, colors: [{ ...palette?.colors[0], color: 0xFF0000FF }, palette?.colors[1]] }]);
    expect(next.textdraws.map(({ color, named }) => [color, named?.color])).toEqual([[0xFF0000FF, { palette: palette?.id, color: "gold" }], [0xFF0000FF, { palette: palette?.id, color: "gold" }]]);
  });

  it("should leave a color as it was while its name, or its alpha, is half typed", () => {
    const [before] = say(PAINTED).document.textdraws;

    expect(follow(PAINTED, PAINTED.replace("color: $gold; box", "color: $go; box")).textdraws[0]).toMatchObject({ color: before?.color, boxColor: before?.boxColor });
    expect(follow(PAINTED, PAINTED.replace("$ink 5", "$ink 5x")).textdraws[0]?.boxColor).toBe(before?.boxColor);
    expect(follow(PAINTED, PAINTED.replace("#F2C14E", "#F2C1")).textdraws[0]?.color).toBe(0xFF22CC11);
    expect(follow(PAINTED, PAINTED.replace("#F2C14E", "#F2C14")).textdraws[0]?.color).toBe(before?.color);
  });

  it("should be put into a document that lost them, for the colors that are still what the text says", () => {
    const { document, reading } = say(PAINTED);
    const lost = { ...document, palettes: [], textdraws: document.textdraws.map(({ named: _, ...textdraw }, index) => index === 0 ? textdraw : { ...textdraw, color: 5 }) };
    const adopted = adoptPalettes(lost, reading);

    expect(adopted?.palettes.map(({ colors, name }) => [name, colors.length])).toEqual([["Los Santos", 2]]);
    expect(adopted?.textdraws[0]?.named).toMatchObject({ color: { color: "gold" }, boxColor: { color: "ink", alpha: 5 } });
    expect(adopted?.textdraws[1]).toBe(lost.textdraws[1]);
    expect(adoptPalettes(document, reading)).toBeNull();
    expect(adoptPalettes({ ...lost, textdraws: lost.textdraws.slice(1) }, reading)).toBeNull();
    expect(adoptPalettes(lost, readSheet("a { }\nb { }\n"))).toBeNull();
  });
});

describe("whether a text says a document", () => {
  it("should be told by every value, the order and the name", () => {
    const { document, reading } = say("@name \"Bank\"; a { shadow: 1; } b { }");
    const [first, second] = document.textdraws;

    expect(isSaid(reading, document)).toBe(true);
    expect(isSaid(reading, structuredClone(document))).toBe(true);
    expect(isSaid(reading, { ...document, name: "Shop" })).toBe(false);
    expect(isSaid(reading, { ...document, textdraws: [second!, first!] })).toBe(false);
    expect(isSaid(reading, { ...document, textdraws: [first!] })).toBe(false);
    expect(isSaid(reading, { ...document, textdraws: [{ ...first!, shadow: 2 }, second!] })).toBe(false);
  });

  it("should not count the name of a document the text does not name, nor a value it has in a way nobody can read", () => {
    const { document, reading } = say("a { color: #F2; }");
    const [textdraw] = document.textdraws;

    expect(isSaid(reading, createDocument({ name: "Shop", textdraws: [{ ...textdraw!, color: 1 }] }))).toBe(true);
    expect(isSaid(reading, createDocument({ name: "Shop", textdraws: [{ ...textdraw!, boxColor: 1 }] }))).toBe(false);
  });
});
