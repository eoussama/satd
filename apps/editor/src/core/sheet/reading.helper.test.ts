import type { ITextDraw } from "@satd/model";

import { applySheetChanges, ESheetProblemCode } from "@satd/dsl";
import { describe, expect, it } from "vitest";

import { applyChange, createDraw, drawChange, PAINTED_SHEET, WRITTEN_SHEET } from "../../test/sheet.ts";
import { followSheet, readSheet, rereadSheet } from "./reading.helper.ts";



describe("reading the text of a document", () => {
  it("should tell its TextDraws, where each is written, and what is wrong", () => {
    const reading = readSheet(WRITTEN_SHEET);

    expect(reading.name).toBe("Bank");
    expect(reading.textdraws.map(textdraw => textdraw.id)).toEqual(["clock", "back", "title", "balance", "debt", "my row", "row", "row#2", "third", "car"]);
    expect(reading.rules.map(rule => WRITTEN_SHEET.slice(rule.head.start, rule.head.end))).toEqual(["clock", "back", "title", "balance", "debt", "\"my row\"", "row", "row", "row", "car"]);
    expect(reading.rules.map(rule => rule.group)).toEqual([null, 0, 0, 1, 1, 1, 0, 2, 2, null]);
    expect(reading.rules.at(8)?.claim).toBe("third");
    expect(reading.faults.map(fault => fault.code)).toEqual([
      ESheetProblemCode.EXPECTED_VALUE,
      ESheetProblemCode.UNKNOWN_PROPERTY,
      ESheetProblemCode.UNKNOWN_VARIABLE,
      ESheetProblemCode.WRONG_VALUE_COUNT,
    ]);
  });

  it("should tell what each named value holds", () => {
    expect(Object.fromEntries(readSheet(WRITTEN_SHEET).variables)).toEqual({
      $gold: { kind: "color", value: 0xF2C14EFF },
      $row: { kind: "number", value: 18 },
      $broken: null,
      $twice: { kind: "number", value: 36 },
    });
  });

  it("should tell a text that names no document from one that names it nothing", () => {
    expect(readSheet("a { }").name).toBeNull();
    expect(readSheet("@name \"\";").name).toBe("");
  });

  it("should tell the values a rule writes and nobody can read", () => {
    const unsaid = (body: string): ReadonlyArray<string> | undefined => readSheet(`a { ${body} }`).rules[0]?.unsaid;

    expect(unsaid("position: 1 2; color: red;")).toEqual([]);
    expect(unsaid("position: 320;")).toEqual(["position 1"]);
    expect(unsaid("color: #F2")).toEqual(["color 0"]);
    expect(unsaid("color:")).toEqual(["color 0"]);
    expect(unsaid("position: 8 - 4;")).toEqual(["position 0", "position 1"]);
    expect(unsaid("shadow: 1; shadow: x;")).toEqual([]);
    expect(unsaid("shadow: 1 2;")).toEqual([]);
    expect(unsaid("id: 4; colour: red; origin: 1;")).toEqual([]);
  });

  it("should tell the values a rule has from a group and nobody can read, from the nearest that shares them", () => {
    const unsaid = (source: string): ReadonlyArray<string> | undefined => readSheet(source).rules[0]?.unsaid;

    expect(unsaid("@group { color: #F2; shadow: 1; a { } }")).toEqual(["color 0"]);
    expect(unsaid("$gold: #F2;\n@group { color: $gold; @group { a { } } }")).toEqual(["color 0"]);
    expect(unsaid("@group { color: #F2; @group { color: red; a { } } }")).toEqual([]);
    expect(unsaid("@group { color: #F2; a { color: red; } }")).toEqual([]);
    expect(unsaid("@group { letter-size: 0.3; a { } }")).toEqual(["letter-size 1"]);
    expect(unsaid("@group { position: 3; a { } }")).toEqual([]);
  });

  it("should tell where a rule is as what nobody can read while the origin of a group around it is", () => {
    const unsaid = (source: string): ReadonlyArray<string> | undefined => readSheet(source).rules[0]?.unsaid;

    expect(unsaid("@group { origin: 20; a { position: 1 2; } }")).toEqual(["position 1"]);
    expect(unsaid("@group { origin: ; @group { origin: 1 1; a { text-size: 100 20; } } }")).toEqual(["position 0", "position 1", "text-size 0"]);
    expect(unsaid("@group { origin: ; a { text-size: 100 20; alignment: center; } }")).toEqual(["position 0", "position 1"]);
  });

  describe("again, where it changed", () => {
    it("should tell what all of the text tells, whatever is typed and wherever", () => {
      let known = 0;

      for (let seed = 1; seed <= 100; seed++) {
        const draw = createDraw(seed);
        let reading = readSheet(seed % 2 === 0 ? PAINTED_SHEET : WRITTEN_SHEET);

        for (let step = 0; step < 4; step++) {
          const change = drawChange(draw, reading.source);
          const source = applyChange(reading.source, change);
          const whole = readSheet(source);
          const again = rereadSheet(reading, source, change);

          if (again !== null) {
            known++;
            expect(again, `seed ${seed}, step ${step}, ${JSON.stringify(change)}`).toEqual(whole);
          }

          reading = whole;
        }
      }

      // Most of what is typed is told by a part of the text, or the test would hold nothing.
      expect(known).toBeGreaterThan(270);
    });

    it("should tell another value of a color of a palette from the palettes alone, with all that goes by it", () => {
      const texts = [
        PAINTED_SHEET,
        "// $gold: #000;\n$plain: #112233; $row: 24;\n@palette Shop { $gold: #F2C14E; $ink: $gold; $dusk: $plain }\n@name \"Shop\";\n$title: $Shop.gold;\n@palette Bank {\n  $gold: #FFD700; // Not that of the shop.\n}\n@group {\n  color: $Shop.gold;\n  a { box-color: $title 128; background-color: $ink; }\n  b { color: $Bank.gold 300; shadow: x; }\n}\nc { color: $title; box-color: $dusk; }",
      ];

      for (const text of texts) {
        const reading = readSheet(text);

        for (const { holds, name, value } of reading.palettes.flatMap(({ definitions }) => definitions)) {
          for (const written of ["#F00", "#FF000080", "0x10203040", "white", "$gold", "$plain"]) {
            const change = { start: value?.start ?? 0, end: value?.end ?? 0, text: written };
            const source = applyChange(text, change);
            const whole = readSheet(source);
            const again = rereadSheet(reading, source, change);

            // What goes by one that could not be read, or cannot be now, says itself what is wrong.
            expect(again, `${name}: ${written}`).toEqual(holds === null || (written.startsWith("$") && again === null) ? null : whole);
          }
        }
      }
    });

    it("should leave what does not go by a color whose value is another as it is", () => {
      const reading = readSheet(PAINTED_SHEET);
      const { value } = reading.palettes[0]!.definitions[0]!;
      const change = { start: value!.start, end: value!.end, text: "#0A0B0C0D" };
      const next = rereadSheet(reading, applyChange(PAINTED_SHEET, change), change);
      const isFollowing = ({ named = {} }: ITextDraw): boolean => Object.values(named).some(({ color }) => color === reading.palettes[0]?.definitions[0]?.name.slice(1));

      expect(next?.textdraws.map((textdraw, index) => textdraw === reading.textdraws[index])).toEqual(reading.textdraws.map(textdraw => !isFollowing(textdraw)));
    });

    it("should tell what is typed in a rule from the rule alone", () => {
      const reading = readSheet(WRITTEN_SHEET);
      const start = WRITTEN_SHEET.indexOf("Bank\";\n    position");
      const change = { start, end: start, text: "The " };
      const next = rereadSheet(reading, applyChange(WRITTEN_SHEET, change), change);

      expect(next?.textdraws[2]?.text).toBe("The Bank");
      expect(next?.textdraws.filter((textdraw, index) => textdraw === reading.textdraws[index])).toHaveLength(reading.textdraws.length - 1);
    });

    it("should tell a rule that is written, one that is taken out and one that is renamed, with the ids of the others", () => {
      const reading = readSheet("row { }\n\nother { }\n\nrow { }\n");
      const added = followSheet(reading, "row { }\n\nrow { }\n\nother { }\n\nrow { }\n", [{ start: 9, end: 9, text: "row { }\n\n" }]);
      const removed = followSheet(reading, "other { }\n\nrow { }\n", [{ start: 0, end: 9, text: "" }]);
      const renamed = followSheet(reading, "roe { }\n\nother { }\n\nrow { }\n", [{ start: 2, end: 3, text: "e" }]);

      expect(added.textdraws.map(textdraw => textdraw.id)).toEqual(["row", "row#2", "other", "row#3"]);
      expect(removed.textdraws.map(textdraw => textdraw.id)).toEqual(["other", "row"]);
      expect(renamed.textdraws.map(textdraw => textdraw.id)).toEqual(["roe", "other", "row"]);
    });

    it("should tell the ids anew when one change takes in several rules and gives only one of them another name", () => {
      const start = WRITTEN_SHEET.indexOf("balance {");
      const change = { start, end: WRITTEN_SHEET.indexOf("debt {") + "debt".length, text: "balance { }\n    row" };
      const next = rereadSheet(readSheet(WRITTEN_SHEET), applyChange(WRITTEN_SHEET, change), change);

      expect(next?.textdraws.map(textdraw => textdraw.id)).toEqual(["clock", "back", "title", "balance", "row", "my row", "row#2", "row#3", "third", "car"]);
    });

    it("should follow several changes at once, in a text of any length", () => {
      const source = `${WRITTEN_SHEET}${"// Nothing is said here.\n".repeat(3000)}`;

      for (const text of [WRITTEN_SHEET, source]) {
        const changes = [{ start: text.indexOf("577"), end: text.indexOf("577") + 3, text: "9" }, { start: text.indexOf("text: \"First"), end: text.indexOf("text: \"First"), text: "shadow: 4; " }];
        const next = applySheetChanges(text, changes);

        expect(followSheet(readSheet(text), next, changes)).toEqual(readSheet(next));
      }
    });

    it("should leave to all of the text what only that tells", () => {
      const reading = readSheet(WRITTEN_SHEET);
      const isTold = (find: string, text: string, length: number = 0): boolean => {
        const start = WRITTEN_SHEET.indexOf(find);
        const change = { start, end: start + length, text };

        return rereadSheet(reading, applyChange(WRITTEN_SHEET, change), change) !== null;
      };

      expect(isTold("18;", "2")).toBe(false);
      expect(isTold("$row: 18;", "", 9)).toBe(false);
      expect(isTold("@name", "// ")).toBe(false);
      expect(isTold("12:00", "/*")).toBe(true);
      expect(isTold("text: \"12:00", "/*")).toBe(false);
      expect(isTold("}\n\n// The panel", "", 1)).toBe(false);
      expect(isTold("title {", "row { id: \"third\"; }\n")).toBe(false);
      expect(isTold("clock {", "$new: 3;\n")).toBe(false);
    });

    it("should read a group that moves without what lies outside of it", () => {
      const reading = readSheet(WRITTEN_SHEET);
      const start = WRITTEN_SHEET.indexOf("8 26;");
      const change = { start, end: start + 1, text: "10" };
      const next = rereadSheet(reading, applyChange(WRITTEN_SHEET, change), change);

      expect(next?.textdraws[3]?.position.x).toBe(210.5);
      expect(next?.textdraws[0]).toBe(reading.textdraws[0]);
    });
  });
});
