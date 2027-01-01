import type { ITextDraw } from "@satd/model";

import type { ISheetEdited, TSheetEdit, TSheetSetFields } from "../../src/types/edit.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ESheetEditKind } from "../../src/enums/edit-kind.enum.ts";
import { SheetEditError } from "../../src/errors/edit.error.ts";
import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { editSheet } from "../../src/helpers/edit.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



/**
 * @description
 * How long an edit of a very large sheet may take, in milliseconds.
 * It takes two seconds, and several more on a busy machine. It took longer than this
 * when every change of an edit went through all the others.
 */
const LARGE_SHEET_TIMEOUT = 90_000;

/**
 * @description
 * Write edits into a sheet, and check what always holds of the result: the changes give the new text
 * from the old one, none of them touches another, and the sheet that is handed back is the new text parsed
 *
 * @param source - The text of the sheet
 * @param edits - The edits
 * @param typed - The text as the user last typed it, if it is known
 * @returns The sheet after the edits
 */
function edit(source: string, edits: ReadonlyArray<TSheetEdit>, typed?: string): ISheetEdited {
  const [error, edited] = editSheet(source, edits, typed);

  invariant(isDefined(edited), `the edits are written: ${error?.message}`);

  expect(applySheetChanges(source, edited.changes)).toBe(edited.source);
  expect(edited.sheet).toEqual(parseSheet(edited.source));

  edited.changes.forEach((change, index) => {
    expect(change.start).toBeGreaterThan(edited.changes[index - 1]?.end ?? -1);
    expect(change.end).toBeGreaterThanOrEqual(change.start);
  });

  return edited;
}

/**
 * @description
 * Make the edit that sets fields of a TextDraw
 *
 * @param id - The id of the TextDraw
 * @param fields - The fields to set
 * @returns The edit
 */
function set(id: string, fields: TSheetSetFields): TSheetEdit {
  return { kind: ESheetEditKind.SET, id, fields };
}

/**
 * @description
 * Set fields of a TextDraw in a sheet, and take the new text
 *
 * @param source - The text of the sheet
 * @param id - The id of the TextDraw
 * @param fields - The fields to set
 * @param typed - The text as the user last typed it, if it is known
 * @returns The new text
 */
function write(source: string, id: string, fields: TSheetSetFields, typed?: string): string {
  return edit(source, [set(id, fields)], typed).source;
}

/**
 * @description
 * Take a TextDraw of a sheet
 *
 * @param source - The text of the sheet
 * @param id - The id of the TextDraw
 * @returns The TextDraw
 */
function draw(source: string, id: string): ITextDraw {
  const textdraw = parseSheet(source).document.textdraws.find(candidate => candidate.id === id);

  invariant(isDefined(textdraw), `the sheet has a TextDraw with the id ${id}`);

  return textdraw;
}

/**
 * @description
 * The sheet the reference shows its edits on
 */
const SHOWN = `$gold: #F2C14E;   // the title

@group panel {
  origin: 200 140;

  title {
    text: "Bank";
    position: 8 4;      // inside the box
    color: $gold;
  }

  debt { text: "Debt: ~r~$200"; position: 8 38; }
}
`;

describe("editSheet", () => {
  it("should hand the sheet back as it is when there is nothing to do", () => {
    expect(edit(SHOWN, [])).toEqual({ source: SHOWN, changes: [], sheet: parseSheet(SHOWN), effects: [], reprinted: false });
  });

  describe("setting a field", () => {
    it("should do nothing when the rule already gives the value, however it is written", () => {
      expect(edit(SHOWN, [set("title", { color: 0xF2C14EFF, position: { x: 208, y: 144 }, text: "Bank", shadow: 2 })])).toMatchObject({ source: SHOWN, changes: [], effects: [] });
      expect(write("a { shadow: (1 + 1); color: white; letter-size: 0.48 1.12; }", "a", { shadow: 2, color: 0xFFFFFFFF })).toBe("a { shadow: (1 + 1); color: white; letter-size: 0.48 1.12; }");
    });

    it("should replace the value in the declaration the rule has", () => {
      expect(write("a {\n  outline: 1;   // thin\n}\n", "a", { outline: 2 })).toBe("a {\n  outline: 2;   // thin\n}\n");
      expect(write("a {\n  text:   \"Old\"  ;\n}\n", "a", { text: "New \"one\"" })).toBe("a {\n  text:   \"New \\\"one\\\"\"  ;\n}\n");
    });

    it("should replace only the numbers that changed", () => {
      const edited = edit("a {\n  position: 320.0   200;\n}\n", [set("a", { position: { x: 320, y: 210 } })]);

      expect(edited.source).toBe("a {\n  position: 320.0   210;\n}\n");
      expect(edited.changes).toEqual([{ start: 24, end: 27, text: "210" }]);
    });

    it("should replace a value in the last declaration of the property, which is the one that counts", () => {
      expect(write("a {\n  outline: 1;\n  outline: 2;\n}\n", "a", { outline: 3 })).toBe("a {\n  outline: 1;\n  outline: 3;\n}\n");
    });

    it("should write every kind of value as a printed sheet writes it", () => {
      const source = "a {\n  scope: global;\n  text: \"x\";\n  position: 1 2;\n  letter-size: 1 2;\n  text-size: 1 2;\n  alignment: left;\n  color: red;\n  use-box: false;\n  box-color: #fff;\n  shadow: 1;\n  outline: 1;\n  background-color: #000;\n  font: 0;\n  proportional: true;\n  selectable: false;\n  preview-model: 1;\n  preview-rotation: 1 2 3;\n  preview-zoom: 2;\n  preview-vehicle-colors: 1 2;\n}\n";
      const written = write(source, "a", {
        scope: EScope.PLAYER,
        text: "~r~Go \\ ñ",
        position: { x: 317.8, y: -0.5 },
        letterSize: { x: 0.3, y: 1.2 },
        textSize: { x: 16, y: 220 },
        alignment: EAlignment.CENTER,
        color: 0xFF8800FF,
        useBox: true,
        boxColor: 0x00000096,
        shadow: 0,
        outline: 1.5,
        backgroundColor: 0x11223344,
        font: EFont.PRICEDOWN,
        proportional: false,
        selectable: true,
        preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 0.9, vehicleColors: [6, -1] },
      });

      expect(written).toBe("a {\n  scope: player;\n  text: \"~r~Go \\\\ ñ\";\n  position: 317.8 -0.5;\n  letter-size: 0.3 1.2;\n  text-size: 16 220;\n  alignment: center;\n  color: #FF8800FF;\n  use-box: true;\n  box-color: #00000096;\n  shadow: 0;\n  outline: 1.5;\n  background-color: #11223344;\n  font: 3;\n  proportional: false;\n  selectable: true;\n  preview-model: 411;\n  preview-rotation: -16 0 -55;\n  preview-zoom: 0.9;\n  preview-vehicle-colors: 6 -1;\n}\n");
    });

    it("should keep a color written after 0x a color written after 0x", () => {
      expect(write("a { color: 0x112233ff; box-color: #112233ff; }", "a", { color: 0xAABBCCDD, boxColor: 0xAABBCCDD })).toBe("a { color: 0xAABBCCDD; box-color: #AABBCCDD; }");
    });

    it("should add a declaration after the last one of the rule, with its indentation", () => {
      expect(write("a {\n    text: \"x\";   // the text\n}\n", "a", { outline: 1 })).toBe("a {\n    text: \"x\";   // the text\n    outline: 1;\n}\n");
      expect(write("a {\n\ttext: \"x\"\n}\n", "a", { useBox: true })).toBe("a {\n\ttext: \"x\"\n\tuse-box: true;\n}\n");
    });

    it("should add the declarations of several fields in the order a sheet is printed in", () => {
      expect(write("a {\n}\n", "a", { outline: 1, color: 0xFFFFFFFF, preview: { zoom: 2 }, text: "x" })).toBe("a {\n  text: \"x\";\n  color: #FFFFFFFF;\n  outline: 1;\n  preview-zoom: 2;\n}\n");
    });

    it("should add a declaration on the line of a rule that stands on one line", () => {
      expect(write(SHOWN, "debt", { outline: 1 })).toContain("  debt { text: \"Debt: ~r~$200\"; position: 8 38; outline: 1; }\n");
    });

    it("should add both numbers of a property that has two, though one of them is the default", () => {
      expect(write("a {\n}\n", "a", { position: { x: 0, y: 5 } })).toBe("a {\n  position: 0 5;\n}\n");
    });

    it("should set a field of a model preview and leave the others alone", () => {
      expect(write("a {\n  preview-rotation: 1 2 3;\n}\n", "a", { preview: { model: 411 } })).toBe("a {\n  preview-rotation: 1 2 3;\n  preview-model: 411;\n}\n");
      expect(draw(write("a { preview-zoom: 2; }", "a", { preview: { rotation: { x: 0, y: 0, z: 9 } } }), "a").preview).toEqual({ model: 0, rotation: { x: 0, y: 0, z: 9 }, zoom: 2, vehicleColors: [-1, -1] });
    });

    it("should take a float as the float32 nearest to it, as the canvas does not hold one", () => {
      const edited = edit("a {\n  position: 230 184;\n}\n", [set("a", { position: { x: 230 + 6.3, y: 184 } })]);

      expect(edited.source).toBe("a {\n  position: 236.3 184;\n}\n");
      expect(edited.sheet.document.textdraws[0]?.position.x).toBe(Math.fround(236.3));
      expect(edited.reprinted).toBe(false);
    });

    it("should never remove a line the user wrote: a field set back to its default says the default", () => {
      expect(write("a {\n  outline: 1;\n  use-box: true;\n}\n", "a", { outline: 0, useBox: false })).toBe("a {\n  outline: 0;\n  use-box: false;\n}\n");
    });

    it("should change the rule of the TextDraw it is asked to, and no other", () => {
      const written = write("row { color: red; }\nrow { color: red; }\nrow { color: red; }\n", "row#2", { color: 0x000000FF });

      expect(written).toBe("row { color: red; }\nrow { color: #000000FF; }\nrow { color: red; }\n");
    });
  });

  describe("a line that could not be read", () => {
    it("should mend a declaration that lacks a value, and add no second line beside it", () => {
      expect(write("a {\n  position: 320 ;\n}\n", "a", { position: { x: 321, y: 200 } })).toBe("a {\n  position: 321 200;\n}\n");
      expect(write("a {\n  position:\n}\n", "a", { position: { x: 1, y: 2 } })).toBe("a {\n  position: 1 2\n}\n");
    });

    it("should mend a declaration whose value could not be read", () => {
      expect(write("a {\n  color: #12;   // soon\n  shadow: 1px\n}\n", "a", { color: 0xFF0000FF, shadow: 1 })).toBe("a {\n  color: #FF0000FF;   // soon\n  shadow: 1\n}\n");
    });

    it("should mend a declaration whose values cannot be told apart", () => {
      expect(write("a {\n  position: 8 + 4 2;\n}\n", "a", { position: { x: 5, y: 6 } })).toBe("a {\n  position: 5 6;\n}\n");
    });

    it("should mend a declaration that has a value too many", () => {
      expect(write("a { position: 1 2 3; }", "a", { position: { x: 5, y: 2 } })).toBe("a { position: 5 2; }");
    });

    it("should end a declaration it mends with a semicolon when the next one runs into it", () => {
      const joined = edit("// stays\na {\n  position:outline: 1;\n}\n", [set("a", { position: { x: 5, y: 6 } })]);
      const run = edit("// stays\na {\n  position: 40 30text-size: 48 48;\n}\n", [set("a", { position: { x: 41, y: 30 } })]);

      expect(joined).toMatchObject({ source: "// stays\na {\n  position: 5 6;outline: 1;\n}\n", reprinted: false });
      expect(joined.sheet.document.textdraws[0]).toMatchObject({ position: { x: 5, y: 6 }, outline: 1 });
      expect(run).toMatchObject({ source: "// stays\na {\n  position: 41 30;size: 48 48;\n}\n", reprinted: false });
    });

    it("should leave a declaration that could not be read alone when the TextDraw has the value all the same", () => {
      expect(write("a {\n  position: 320 ;\n  outline: 1;\n}\n", "a", { position: { x: 320, y: 0 }, outline: 2 })).toBe("a {\n  position: 320 ;\n  outline: 2;\n}\n");
    });

    it("should write into a rule that is not closed", () => {
      const edited = edit("a {\n  text: \"x\"\n\nb {\n  position: 1 2;\n}\n", [set("a", { color: 0xFF0000FF })]);

      expect(edited.source).toBe("a {\n  text: \"x\"\n  color: #FF0000FF;\n\nb {\n  position: 1 2;\n}\n");
      expect(edited.reprinted).toBe(false);
      expect(edited.sheet.problems.map(problem => problem.code)).toEqual(["unclosed-block"]);
    });

    it("should leave the problems of other lines where they are", () => {
      const edited = edit("a {\n  colour: red;\n  shadow: 1;\n}\n", [set("a", { shadow: 0 })]);

      expect(edited.source).toBe("a {\n  colour: red;\n  shadow: 0;\n}\n");
      expect(edited.sheet.problems.map(problem => problem.code)).toEqual(["unknown-property"]);
    });

    it("should write into a rule on one line that holds nothing but a line that could not be read, and not print the sheet anew", () => {
      const edited = edit("// stays\na { text \"x\" }\n", [set("a", { shadow: 1 })]);

      expect(edited.source).toBe("// stays\na { text \"x\"; shadow: 1; }\n");
      expect(edited.reprinted).toBe(false);
      expect(edited.sheet.problems.map(problem => problem.code)).toEqual(["expected-colon"]);
    });

    it("should write into a rule that is not closed before the block that follows it on its line", () => {
      const edited = edit("// stays\na { shadow: 1; b { }\n", [set("a", { outline: 1 })]);

      expect(edited.source).toBe("// stays\na { shadow: 1; outline: 1; b { }\n");
      expect(edited.reprinted).toBe(false);
    });

    it("should leave the comment that ends the line of the brace of a rule that is not closed where it is", () => {
      expect(write("a {   // soon\n\nb { }\n", "a", { outline: 1 })).toBe("a {   // soon\n  outline: 1;\n\nb { }\n");
    });
  });

  describe("named values and arithmetic", () => {
    it("should replace a name by the new value, and tell that the place left its name", () => {
      const edited = edit(SHOWN, [set("title", { color: 0xFFD166FF })]);

      expect(edited.source).toBe(SHOWN.replace("color: $gold;", "color: #FFD166FF;"));
      expect(edited.effects).toEqual([{ kind: "detached", id: "title", property: "color" }]);
    });

    it("should never rewrite a definition, so that the other uses keep it", () => {
      const source = "$gold: #F2C14E;\na { color: $gold; }\nb { color: $gold; }\n";
      const written = write(source, "a", { color: 0x000000FF });

      expect(written).toBe("$gold: #F2C14E;\na { color: #000000FF; }\nb { color: $gold; }\n");
      expect(draw(written, "b").color).toBe(0xF2C14EFF);
    });

    it("should replace arithmetic by the new number, and leave what did not change as it is written", () => {
      const edited = edit("$w: 100;\na { position: ($w / 2) 4; }\n", [set("a", { position: { x: 50, y: 9 } })]);

      expect(edited.source).toBe("$w: 100;\na { position: ($w / 2) 9; }\n");
      expect(edited.effects).toEqual([]);

      const moved = edit("$w: 100;\na { position: ($w / 2) -$w; }\n", [set("a", { position: { x: 60, y: -100 } })]);

      expect(moved.source).toBe("$w: 100;\na { position: 60 -$w; }\n");
      expect(moved.effects).toEqual([{ kind: "detached", id: "a", property: "position" }]);
    });

    it("should tell of a name that a mended line loses", () => {
      const edited = edit("$x: 5;\na { position: $x; }\n", [set("a", { position: { x: 5, y: 7 } })]);

      expect(edited.source).toBe("$x: 5;\na { position: 5 7; }\n");
      expect(edited.effects).toEqual([{ kind: "detached", id: "a", property: "position" }]);
    });
  });

  describe("in a group", () => {
    it("should write a place counted from the group", () => {
      const edited = edit(SHOWN, [set("title", { position: { x: 212, y: 144 } })]);

      expect(edited.source).toBe(SHOWN.replace("position: 8 4;", "position: 12 4;"));
      expect(edited.changes).toEqual([{ start: SHOWN.indexOf("8 4"), end: SHOWN.indexOf("8 4") + 1, text: "12" }]);
      expect(edited.effects).toEqual([]);
    });

    it("should write the shortest decimal that lands on the float32 that was asked for", () => {
      const source = "@group { origin: 200.5 0; a { position: 0 0; } }";

      expect(write(source, "a", { position: { x: 210.3, y: 0 } })).toBe("@group { origin: 200.5 0; a { position: 9.8 0; } }");
      expect(draw(write(source, "a", { position: { x: 210.3, y: 0 } }), "a").position.x).toBe(Math.fround(210.3));
    });

    it("should add a position to a rule that had none, counted from the group", () => {
      expect(write("@group {\n  origin: 200 140;\n\n  a {\n  }\n}\n", "a", { position: { x: 190, y: 150 } })).toBe("@group {\n  origin: 200 140;\n\n  a {\n    position: -10 10;\n  }\n}\n");
    });

    it("should write the x of a text size that is a place counted from the group, and its y as it is", () => {
      const source = "@group {\n  origin: 200 140;\n  a { text-size: 240 12; }\n  b { alignment: center; text-size: 240 12; }\n}\n";

      expect(write(source, "a", { textSize: { x: 460, y: 20 } })).toContain("a { text-size: 260 20; }");
      expect(write(source, "b", { textSize: { x: 260, y: 20 } })).toContain("b { alignment: center; text-size: 260 20; }");
    });

    it("should never rewrite an origin or a shared declaration: the rule gets a line of its own", () => {
      const source = "@group menu {\n  origin: 320 150;\n  outline: 1;\n\n  a { text: \"A\"; }\n  b { text: \"B\"; }\n}\n";
      const edited = edit(source, [set("a", { outline: 2 }), set("b", { position: { x: 330, y: 150 } })]);

      expect(edited.source).toBe("@group menu {\n  origin: 320 150;\n  outline: 1;\n\n  a { text: \"A\"; outline: 2; }\n  b { text: \"B\"; position: 10 0; }\n}\n");
      expect(edited.effects).toEqual([]);
    });

    it("should write the default into a rule whose group shares something else", () => {
      expect(write("@group { outline: 1; a { } b { } }", "a", { outline: 0 })).toBe("@group { outline: 1; a { outline: 0; } b { } }");
    });

    it("should rewrite the x of a text size whose meaning the alignment changes, and tell", () => {
      const edited = edit("@group g {\n  origin: 200 140;\n  back { text-size: 240 0; }\n}\n", [set("back", { alignment: EAlignment.CENTER })]);

      expect(edited.source).toBe("@group g {\n  origin: 200 140;\n  back { text-size: 440 0; alignment: center; }\n}\n");
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "back", property: "text-size" }]);
      expect(edited.sheet.document.textdraws[0]?.textSize).toEqual({ x: 440, y: 0 });
    });

    it("should give a rule a text size of its own when the font changes what the shared one means", () => {
      const edited = edit("@group g {\n  origin: 200 140;\n  text-size: 48 48;\n  a { }\n}\n", [set("a", { font: EFont.SPRITE })]);

      expect(edited.source).toBe("@group g {\n  origin: 200 140;\n  text-size: 48 48;\n  a { text-size: 248 48; font: 4; }\n}\n");
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "a", property: "text-size" }]);
    });

    it("should leave the text size alone when the alignment changes between left and right", () => {
      const edited = edit("@group g { origin: 200 140; back { text-size: 240 0; } }", [set("back", { alignment: EAlignment.RIGHT })]);

      expect(edited.source).toBe("@group g { origin: 200 140; back { text-size: 240 0; alignment: right; } }");
      expect(edited.effects).toEqual([]);
    });
  });

  describe("a line the write-back added itself", () => {
    /**
     * @description
     * A sheet as the user typed it: a rule that writes a shadow of 2, which is the default, and nothing of a box
     */
    const TYPED = "a {\n  text: \"x\";\n  shadow: 2;\n}\n";

    it("should remove a line that the typed text does not have when the value is back to the default", () => {
      const on = write(TYPED, "a", { useBox: true }, TYPED);

      expect(on).toBe("a {\n  text: \"x\";\n  shadow: 2;\n  use-box: true;\n}\n");
      expect(write(on, "a", { useBox: false }, TYPED)).toBe(TYPED);
    });

    it("should keep a line that the typed text has, though it says the default", () => {
      const changed = write(TYPED, "a", { shadow: 1 }, TYPED);

      expect(changed).toBe("a {\n  text: \"x\";\n  shadow: 1;\n}\n");
      expect(write(changed, "a", { shadow: 2 }, TYPED)).toBe(TYPED);
    });

    it("should remove nothing when the typed text is not given", () => {
      const on = write(TYPED, "a", { useBox: true });

      expect(write(on, "a", { useBox: false })).toBe("a {\n  text: \"x\";\n  shadow: 2;\n  use-box: false;\n}\n");
    });

    it("should remove a line when the value is back to what the group shares", () => {
      const typed = "@group { outline: 1; a { } }";
      const changed = write(typed, "a", { outline: 0, position: { x: 5, y: 5 } }, typed);

      expect(changed).toBe("@group { outline: 1; a { position: 5 5; outline: 0; } }");
      expect(write(changed, "a", { outline: 1, position: { x: 0, y: 0 } }, typed)).toBe(typed);
    });

    it("should remove a line from a rule on one line, and from a rule the user did not type at all", () => {
      const typed = "a { text: \"x\"; }\n";
      const added = edit(typed, [{ kind: ESheetEditKind.ADD, index: 1, textdraw: createTextDraw({ id: "b", name: "b", outline: 1 }) }], typed).source;

      expect(write("a { text: \"x\"; outline: 1; }\n", "a", { outline: 0 }, typed)).toBe(typed);
      expect(added).toBe("a { text: \"x\"; }\n\nb {\n  outline: 1;\n}\n");
      expect(write(added, "b", { outline: 0 }, typed)).toBe("a { text: \"x\"; }\n\nb {\n}\n");
    });

    it("should remove only the lines of the fields that are set", () => {
      const typed = "a {\n}\n";
      const source = "a {\n  shadow: 2;\n  outline: 0;\n}\n";

      expect(write(source, "a", { outline: 0 }, typed)).toBe("a {\n  shadow: 2;\n}\n");
    });

    it("should give the typed text back when the rule is not closed and the text ends with no line end", () => {
      const typed = "a { shadow: 1";
      const on = write(typed, "a", { useBox: true }, typed);

      expect(on).toBe("a { shadow: 1\n  use-box: true;");
      expect(write(on, "a", { useBox: false }, typed)).toBe(typed);
    });

    it("should remove 150,000 lines of one property, which are more than a call takes arguments", () => {
      const [, edited] = editSheet(`a {\n${"shadow: 1;\n".repeat(150000)}}\n`, [set("a", { shadow: 2 })], "a {\n}\n");

      expect(edited?.source).toBe("a {\n}\n");
      expect(edited?.reprinted).toBe(false);
    }, LARGE_SHEET_TIMEOUT);
  });

  describe("adding", () => {
    /**
     * @description
     * Make the edit that adds a TextDraw
     *
     * @param index - The place it takes in the order
     * @param textdraw - What the TextDraw is made from
     * @returns The edit
     */
    function add(index: number, textdraw: Parameters<typeof createTextDraw>[0]): TSheetEdit {
      return { kind: ESheetEditKind.ADD, index, textdraw: createTextDraw(textdraw) };
    }

    it("should write a rule at the end of the sheet, with only what differs from the defaults", () => {
      const edited = edit(SHOWN, [add(2, { id: "close", name: "close", text: "X", position: { x: 428, y: 142 } })]);

      expect(edited.source).toBe(`${SHOWN}\nclose {\n  text: "X";\n  position: 428 142;\n}\n`.replace("}\n\nclose", "}\n\nclose"));
      expect(edited.source.endsWith("}\n\nclose {\n  text: \"X\";\n  position: 428 142;\n}\n")).toBe(true);
      expect(edited.effects).toEqual([]);
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["title", "debt", "close"]);
    });

    it("should write a rule into an empty sheet", () => {
      expect(edit("", [add(0, { id: "a", name: "a", text: "Hi" })]).source).toBe("a {\n  text: \"Hi\";\n}\n");
    });

    it("should write a TextDraw with nothing but the defaults as an empty rule", () => {
      expect(edit("a { }\n", [add(1, { id: "b", name: "b" })]).source).toBe("a { }\n\nb {\n}\n");
    });

    it("should write a rule before the first one, above its comment", () => {
      expect(edit("// first\na { }\n", [add(0, { id: "n", name: "n" })]).source).toBe("n {\n}\n\n// first\na { }\n");
    });

    it("should write the id of a TextDraw that its name does not give, first in its rule", () => {
      expect(edit("a { }\n", [add(1, { id: "0f3a", name: "close", outline: 1 })]).source).toBe("a { }\n\nclose {\n  id: \"0f3a\";\n  outline: 1;\n}\n");
    });

    it("should write a name that is no word as a text", () => {
      expect(edit("", [add(0, { id: "x y", name: "x y" })]).source).toBe("\"x y\" {\n}\n");
    });

    it("should make a rule that is added between two rules of a group a member of it, with what the group does not give it", () => {
      const source = "@group menu {\n  origin: 320 150;\n  outline: 1;\n  font: 2;\n\n  a { text: \"A\"; }\n\n  b { text: \"B\"; position: 0 18; }\n}\n";
      const edited = edit(source, [add(1, { id: "mid", name: "mid", text: "M", position: { x: 320, y: 159 }, outline: 1, font: EFont.MENU })]);

      expect(edited.source).toBe("@group menu {\n  origin: 320 150;\n  outline: 1;\n  font: 2;\n\n  a { text: \"A\"; }\n\n  mid {\n    text: \"M\";\n    position: 0 9;\n  }\n\n  b { text: \"B\"; position: 0 18; }\n}\n");
      expect(edited.effects).toEqual([]);
    });

    it("should write a default the group does not give into such a rule", () => {
      const source = "@group menu {\n  outline: 1;\n  a { }\n  b { }\n}\n";

      expect(edit(source, [add(1, { id: "mid", name: "mid" })]).source).toBe("@group menu {\n  outline: 1;\n  a { }\n\n  mid {\n    outline: 0;\n  }\n  b { }\n}\n");
    });

    it("should write a rule that is added next to the edge of a group outside it", () => {
      const source = "@group g {\n  origin: 10 10;\n  a { }\n}\n\nb { }\n";

      expect(edit(source, [add(0, { id: "n", name: "n" })]).source).toBe("n {\n}\n\n@group g {\n  origin: 10 10;\n  a { }\n}\n\nb { }\n");
      expect(edit(source, [add(1, { id: "n", name: "n" })]).source).toBe("@group g {\n  origin: 10 10;\n  a { }\n}\n\nn {\n}\n\nb { }\n");
    });

    it("should keep the ids of the rules below a rule that takes the id their name gave them", () => {
      const edited = edit("row { }\nrow { }\n", [add(0, { id: "x", name: "row" })]);

      expect(edited.source).toBe("row {\n  id: \"x\";\n}\n\nrow { }\nrow { }\n");
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["x", "row", "row#2"]);
      expect(edited.effects).toEqual([]);
    });

    it("should end the lines of the rule as the sheet does, and indent it as the sheet does", () => {
      expect(edit("a {\r\n\ttext: \"x\";\r\n}\r\n", [add(1, { id: "b", name: "b", outline: 1 })]).source).toBe("a {\r\n\ttext: \"x\";\r\n}\r\n\r\nb {\r\n\toutline: 1;\r\n}\r\n");
    });
  });

  describe("removing", () => {
    it("should take the lines of the rule out, and one of the blank lines around it", () => {
      const edited = edit(SHOWN, [{ kind: ESheetEditKind.REMOVE, id: "debt" }]);

      expect(edited.source).toBe(SHOWN.replace("\n  debt { text: \"Debt: ~r~$200\"; position: 8 38; }\n", ""));
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["title"]);
      expect(edited.effects).toEqual([]);
    });

    it("should take the comment lines right above the rule with it", () => {
      expect(edit("a { }\n\n// about b\nb { }\n\nc { }\n", [{ kind: ESheetEditKind.REMOVE, id: "b" }]).source).toBe("a { }\n\nc { }\n");
    });

    it("should take out a group with its last rule, and leave one that never had any", () => {
      expect(edit("// g\n@group g {\n  origin: 1 1;\n  a { }\n}\n\nb { }\n", [{ kind: ESheetEditKind.REMOVE, id: "a" }]).source).toBe("b { }\n");
      expect(edit("@group g {\n  origin: 1 1;\n}\n\na { }\n\nb { }\n", [{ kind: ESheetEditKind.REMOVE, id: "a" }]).source).toBe("@group g {\n  origin: 1 1;\n}\n\nb { }\n");
    });

    it("should leave a definition that nothing uses any longer", () => {
      expect(edit("$gold: #F2C14E;\na { color: $gold; }\n", [{ kind: ESheetEditKind.REMOVE, id: "a" }]).source).toBe("$gold: #F2C14E;\n");
    });

    it("should keep the ids of the rules below, with an id line, and tell", () => {
      const edited = edit("row { }\nrow { }\nrow { text: \"x\"; }\n", [{ kind: ESheetEditKind.REMOVE, id: "row" }]);

      expect(edited.source).toBe("row { id: \"row#2\"; }\nrow { text: \"x\"; id: \"row#3\"; }\n");
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["row#2", "row#3"]);
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "row#2", property: "id" }, { kind: "adjusted", id: "row#3", property: "id" }]);
    });

    it("should keep the ids of 20,000 rules below, in a time that grows with their number", () => {
      const [, edited] = editSheet("row { }\n".repeat(20001), [{ kind: ESheetEditKind.REMOVE, id: "row" }]);

      expect(edited?.reprinted).toBe(false);
      expect(edited?.changes).toHaveLength(20001);
      expect(edited?.effects).toHaveLength(20000);
      expect(edited?.source.startsWith("row { id: \"row#2\"; }\nrow { id: \"row#3\"; }\n")).toBe(true);
      expect(edited?.sheet.document.textdraws.at(-1)?.id).toBe("row#20001");
    }, LARGE_SHEET_TIMEOUT);

    it("should write anew an id that was taken and is not any longer, so that its TextDraw keeps the id it has", () => {
      const edited = edit("a { id: \"x\"; }\nb { id: \"x\"; }\n", [{ kind: ESheetEditKind.REMOVE, id: "x" }]);

      expect(edited.source).toBe("b { id: \"b\"; }\n");
      expect(edited.sheet.problems).toEqual([]);
      expect(edited.reprinted).toBe(false);
    });
  });

  describe("an id that was taken", () => {
    it("should be left as it is written by an edit that does not change what stands above it", () => {
      const source = "a { id: \"x\"; }\nb { id: \"x\"; }\nc { id: \"y\"; id: \"x\"; }\n";
      const edited = edit(source, [set("x", { outline: 1 }), set("b", { outline: 1 }), set("c", { outline: 1 })]);

      expect(edited.source).toBe("a { id: \"x\"; outline: 1; }\nb { id: \"x\"; outline: 1; }\nc { id: \"y\"; id: \"x\"; outline: 1; }\n");
      expect(edited.effects).toEqual([]);
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["x", "b", "c"]);
    });

    it("should be written anew when the TextDraw that had it goes, so that every TextDraw keeps the id it has", () => {
      const edited = edit("a { id: \"x\"; }\nb { id: \"x\"; }\nc { id: \"x\"; }\n", [{ kind: ESheetEditKind.REMOVE, id: "x" }]);

      expect(edited.source).toBe("b { id: \"b\"; }\nc { id: \"c\"; }\n");
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["b", "c"]);
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "b", property: "id" }, { kind: "adjusted", id: "c", property: "id" }]);
      expect(edited.sheet.problems).toEqual([]);
    });
  });

  describe("renaming", () => {
    it("should replace the name, and keep the id with an id line when the old name gave it", () => {
      const edited = edit(SHOWN, [{ kind: ESheetEditKind.RENAME, id: "title", name: "heading" }]);

      expect(edited.source).toBe(SHOWN.replace("title {", "heading {").replace("    color: $gold;\n", "    color: $gold;\n    id: \"title\";\n"));
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "title", property: "id" }]);
      expect(edited.sheet.document.textdraws[0]).toMatchObject({ id: "title", name: "heading" });
    });

    it("should add no id line when the rule writes its id", () => {
      const edited = edit("a { id: \"k1\"; }", [{ kind: ESheetEditKind.RENAME, id: "k1", name: "b" }]);

      expect(edited.source).toBe("b { id: \"k1\"; }");
      expect(edited.effects).toEqual([]);
    });

    it("should add no id line when the new name gives the same id", () => {
      expect(edit("\"title\" { }", [{ kind: ESheetEditKind.RENAME, id: "title", name: "title" }]).source).toBe("\"title\" { }");
      expect(edit("a { id: \"b\"; }", [{ kind: ESheetEditKind.RENAME, id: "b", name: "b" }]).source).toBe("b { id: \"b\"; }");
    });

    it("should write a name that is no word as a text, and a word in the place of a text", () => {
      expect(edit("a { }", [{ kind: ESheetEditKind.RENAME, id: "a", name: "x y" }]).source).toBe("\"x y\" { id: \"a\"; }");
      expect(edit("\"x y\" { }", [{ kind: ESheetEditKind.RENAME, id: "x y", name: "xy" }]).source).toBe("xy { id: \"x y\"; }");
    });

    it("should name a rule that has no name", () => {
      expect(edit("{ text: \"x\"; }", [{ kind: ESheetEditKind.RENAME, id: "", name: "named" }]).source).toBe("named { text: \"x\"; id: \"\"; }");
    });

    it("should replace a name that could not be read", () => {
      const edited = edit("my button { }", [{ kind: ESheetEditKind.RENAME, id: "my button", name: "button" }]);

      expect(edited.source).toBe("button { id: \"my button\"; }");
      expect(edited.sheet.problems).toEqual([]);
    });

    it("should leave the ids of the other rules as they are", () => {
      const edited = edit("row { }\nrow { }\nother { }\n", [{ kind: ESheetEditKind.RENAME, id: "other", name: "row" }]);

      expect(edited.source).toBe("row { }\nrow { }\nrow { id: \"other\"; }\n");
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["row", "row#2", "other"]);
    });
  });

  describe("moving", () => {
    it("should cut a rule with the comment lines right above it, and put it between its new neighbors", () => {
      const edited = edit("a { }\n\n// about b\nb {\n  shadow: 1;\n}\n\nc { }\n", [{ kind: ESheetEditKind.MOVE, id: "b", index: 0 }]);

      expect(edited.source).toBe("// about b\nb {\n  shadow: 1;\n}\n\na { }\n\nc { }\n");
      expect(edited.effects).toEqual([]);
      expect(edited.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["b", "a", "c"]);
    });

    it("should move a rule to the end", () => {
      expect(edit("a { }\n\nb { }\n\nc { }\n", [{ kind: ESheetEditKind.MOVE, id: "a", index: 2 }]).source).toBe("b { }\n\nc { }\n\na { }\n");
    });

    it("should do nothing when the rule stays where it is", () => {
      expect(edit(SHOWN, [{ kind: ESheetEditKind.MOVE, id: "debt", index: 1 }])).toMatchObject({ source: SHOWN, changes: [] });
    });

    it("should move a rule among the rules of its group as it is written", () => {
      const source = "@group g {\n  origin: 100 50;\n\n  a { text: \"A\"; }\n\n  b { text: \"B\"; position: 0 18; }\n\n  c { text: \"C\"; position: 0 36; }\n}\n";
      const edited = edit(source, [{ kind: ESheetEditKind.MOVE, id: "c", index: 1 }]);

      expect(edited.source).toBe("@group g {\n  origin: 100 50;\n\n  a { text: \"A\"; }\n\n  c { text: \"C\"; position: 0 36; }\n\n  b { text: \"B\"; position: 0 18; }\n}\n");
      expect(edited.effects).toEqual([]);
    });

    it("should keep a rule that leaves its group where it was and as it looked, and tell of the lines that takes", () => {
      const source = "@group g {\n  origin: 100 50;\n  outline: 1;\n  font: 2;\n\n  // first\n  a { text: \"A\"; }\n\n  b { text: \"B\"; position: 0 18; }\n}\n\nc { }\n";
      const edited = edit(source, [{ kind: ESheetEditKind.MOVE, id: "a", index: 2 }]);

      expect(edited.source).toBe("@group g {\n  origin: 100 50;\n  outline: 1;\n  font: 2;\n\n  b { text: \"B\"; position: 0 18; }\n}\n\nc { }\n\n// first\na { text: \"A\"; position: 100 50; outline: 1; font: 2; }\n");
      expect(edited.effects).toEqual([
        { kind: "adjusted", id: "a", property: "position" },
        { kind: "adjusted", id: "a", property: "outline" },
        { kind: "adjusted", id: "a", property: "font" },
      ]);
    });

    it("should keep a rule that enters a group where it was and as it looked", () => {
      const source = "@group g {\n  origin: 100 50;\n  outline: 1;\n\n  a { text: \"A\"; }\n\n  b { text: \"B\"; position: 0 18; }\n}\n\nc {\n  text: \"C\";\n}\n";
      const edited = edit(source, [{ kind: ESheetEditKind.MOVE, id: "c", index: 1 }]);

      expect(edited.source).toBe("@group g {\n  origin: 100 50;\n  outline: 1;\n\n  a { text: \"A\"; }\n\n  c {\n    text: \"C\";\n    position: -100 -50;\n    outline: 0;\n  }\n\n  b { text: \"B\"; position: 0 18; }\n}\n");
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "c", property: "position" }, { kind: "adjusted", id: "c", property: "outline" }]);
      expect(edited.sheet.document.textdraws[1]).toEqual(createTextDraw({ id: "c", name: "c", group: "g", text: "C" }));
    });

    it("should keep the ids of the rules whose name gave them one by their place", () => {
      const edited = edit("row { text: \"1\"; }\nrow { text: \"2\"; }\n", [{ kind: ESheetEditKind.MOVE, id: "row#2", index: 0 }]);

      expect(edited.source).toBe("row { text: \"2\"; id: \"row#2\"; }\n\nrow { text: \"1\"; }\n");
      expect(edited.sheet.document.textdraws.map(textdraw => [textdraw.id, textdraw.text])).toEqual([["row#2", "2"], ["row", "1"]]);
    });
  });

  describe("groups", () => {
    /**
     * @description
     * Hold TextDraws and groups together in a group named Group 1
     *
     * @param source - The text of the sheet
     * @param textdraws - The ids of the TextDraws
     * @param groups - The ids of the groups, none unless given
     * @returns The sheet after that
     */
    const group = (source: string, textdraws: ReadonlyArray<string>, groups: ReadonlyArray<string> = []) => edit(source, [{ kind: ESheetEditKind.GROUP, group: { id: "Group 1", name: "Group 1" }, textdraws, groups }]);

    it("should wrap no more than what is grouped where a brace is too many, and keep the text as it was typed", () => {
      const edited = group("// first\na { text: \"A\"; }\n}\n\n// second\nb { text: \"B\"; }\n\n// apart\nc { }\n", ["a", "b"]);

      expect(edited.reprinted).toBe(false);
      expect(edited.source).toBe("}\n\n@group \"Group 1\" {\n  // first\n  a { text: \"A\"; }\n\n  // second\n  b { text: \"B\"; }\n}\n\n// apart\nc { }\n");
      expect(edited.sheet.document.textdraws.map(textdraw => [textdraw.id, textdraw.group])).toEqual([["a", "Group 1"], ["b", "Group 1"], ["c", null]]);
    });

    it("should wrap the rules of a group and leave every comment and every line of theirs", () => {
      const edited = group("// first\na {\n  text: \"A\"; // here\n}\n\n// between\n\nb { outline: 1; } // b\n\n/* about\n   c */\nc {\n}\n\nd { }\n", ["a", "b", "c"]);

      expect(edited.source).toBe("@group \"Group 1\" {\n  // first\n  a {\n    text: \"A\"; // here\n  }\n\n  // between\n\n  b { outline: 1; } // b\n\n  /* about\n     c */\n  c {\n  }\n}\n\nd { }\n");
      expect(edited.effects).toEqual([]);
      expect(edited.sheet.document.groups).toEqual([{ id: "Group 1", name: "Group 1", group: null }]);
    });

    it("should bring together what is apart where the topmost stands", () => {
      expect(group("a { }\n\nb { }\n\n// c\nc { }\n\nd { }\n", ["a", "c"]).source).toBe("b { }\n\n@group \"Group 1\" {\n  a { }\n\n  // c\n  c { }\n}\n\nd { }\n");
    });

    it("should leave the origin and what a group shares alone when it goes into another", () => {
      const panel = "@group panel {\n  origin: 200 140;\n  shadow: 1;\n\n  back { }\n}";

      expect(group(`a { }\n\n${panel}\n`, ["a"], ["panel"]).source).toBe(`@group "Group 1" {\n  a { }\n\n${panel.split("\n").map(line => line === "" ? line : `  ${line}`).join("\n")}\n}\n`);
    });

    it("should make a group in a group, which goes on to place and dress what is in it", () => {
      const edited = group("@group panel {\n  origin: 200 140;\n  shadow: 1;\n\n  a { position: 4 4; }\n\n  b { }\n\n  c { }\n}\n", ["a", "b"]);

      expect(edited.source).toBe("@group panel {\n  origin: 200 140;\n  shadow: 1;\n\n  @group \"Group 1\" {\n    a { position: 4 4; }\n\n    b { }\n  }\n\n  c { }\n}\n");
      expect(edited.sheet.document.textdraws[0]).toMatchObject({ position: { x: 204, y: 144 }, shadow: 1 });
    });

    it("should have a rule that leaves its group for another say what that group gave it", () => {
      const edited = group("@group panel {\n  origin: 200 140;\n  shadow: 1;\n\n  a { position: 4 4; }\n\n  b { }\n}\n\nc { }\n", ["a", "c"]);

      expect(edited.source).toBe("@group panel {\n  origin: 200 140;\n  shadow: 1;\n\n  b { }\n}\n\n@group \"Group 1\" {\n  a { position: 204 144; shadow: 1; }\n\n  c { }\n}\n");
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "a", property: "position" }, { kind: "adjusted", id: "a", property: "shadow" }]);
    });

    it("should put a named value that stands among the rules above the group", () => {
      expect(group("a { }\n\n// gold\n$gold: #F2C14E; // the title\n\nb { color: $gold; }\n", ["a", "b"]).source).toBe("// gold\n$gold: #F2C14E; // the title\n\n@group \"Group 1\" {\n  a { }\n\n  b { color: $gold; }\n}\n");
    });

    it("should put a palette that stands among the rules above the group, whole and with its comments", () => {
      expect(group("a { }\n\n// Shop\n@palette Shop {\n  // the title\n  $gold: #F2C14E;\n\n  $ink: #111; // back\n}\n\nb { color: $gold; }\n", ["a", "b"]).source)
        .toBe("// Shop\n@palette Shop {\n  // the title\n  $gold: #F2C14E;\n\n  $ink: #111; // back\n}\n\n@group \"Group 1\" {\n  a { }\n\n  b { color: $gold; }\n}\n");
    });

    it("should give rules that share a line lines of their own", () => {
      expect(group("a { } b { } c { }\n", ["b"]).source).toBe("a { }\n@group \"Group 1\" {\n  b { }\n}\nc { }\n");
    });

    it("should end its lines as the sheet does, and indent as it does", () => {
      expect(group("a {\r\n\toutline: 1;\r\n}\r\n\r\nb { }\r\n", ["a", "b"]).source).toBe("@group \"Group 1\" {\r\n\ta {\r\n\t\toutline: 1;\r\n\t}\r\n\r\n\tb { }\r\n}\r\n");
    });

    it("should take a group apart: its rules say what it gave them, and its comments stay", () => {
      const edited = edit("a { }\n\n// the panel\n@group panel { // open\n  origin: 200 140;\n  shadow: 1; // soft\n\n  // back\n  back {\n    text-size: 240 0;\n  }\n\n  @group body {\n    origin: 8 26;\n\n    debt { }\n  }\n  // the end\n}\n\nb { }\n", [{ kind: ESheetEditKind.UNGROUP, id: "panel" }]);

      expect(edited.source).toBe("a { }\n\n// the panel\n// open\n// soft\n\n// back\nback {\n  text-size: 440 0;\n  position: 200 140;\n  shadow: 1;\n}\n\n@group body {\n  origin: 8 26;\n\n  debt { position: 200 140; shadow: 1; }\n}\n// the end\n\nb { }\n");
      expect(edited.sheet.document.groups).toEqual([{ id: "body", name: "body", group: null }]);
    });

    it("should give back the text there was when what was held together is taken apart", () => {
      const source = "// a\na {\n  outline: 1; // yes\n}\n\nb { }\n\n// c\n\nc {\n}\n\nd { }\n";
      const grouped = group(source, ["a", "b", "c"]).source;

      expect(edit(grouped, [{ kind: ESheetEditKind.UNGROUP, id: "Group 1" }]).source).toBe(source);
    });

    it("should take apart one that stands on one line", () => {
      expect(edit("@group g { outline: 1; a { } b { } }\n", [{ kind: ESheetEditKind.UNGROUP, id: "g" }]).source).toBe("a { outline: 1; } b { outline: 1; }\n");
    });

    it("should name a group, and have it write its id when the name gives another", () => {
      const edited = edit("@group g {\n  a { }\n}\n", [{ kind: ESheetEditKind.RENAME_GROUP, id: "g", name: "Shop front" }]);

      expect(edited.source).toBe("@group \"Shop front\" {\n  id: \"g\";\n\n  a { }\n}\n");
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "g", property: "id", isGroup: true }]);
      expect(edit(edited.source, [{ kind: ESheetEditKind.RENAME_GROUP, id: "g", name: "" }]).source).toBe("@group {\n  id: \"g\";\n\n  a { }\n}\n");
    });

    it("should keep the id of a group of the same name when the one above it goes", () => {
      const edited = edit("@group row {\n  a { }\n}\n\n@group row {\n  shadow: 1;\n\n  b { }\n}\n", [{ kind: ESheetEditKind.UNGROUP, id: "row" }]);

      expect(edited.source).toBe("a { }\n\n@group row {\n  id: \"row#2\";\n  shadow: 1;\n\n  b { }\n}\n");
    });

    it("should put a TextDraw into the group it says it is in, at its end as well", () => {
      const source = "@group g {\n  a { }\n}\n\nb { }\n";
      const textdraw = createTextDraw({ id: "c", name: "c", group: "g" });

      expect(edit(source, [{ kind: ESheetEditKind.ADD, index: 1, textdraw }]).source).toBe("@group g {\n  a { }\n\n  c {\n  }\n}\n\nb { }\n");
      expect(edit(source, [{ kind: ESheetEditKind.MOVE, id: "b", index: 1, group: "g" }]).source).toBe("@group g {\n  a { }\n\n  b { }\n}\n");
      expect(edit(source, [{ kind: ESheetEditKind.MOVE, id: "b", index: 0, group: null }]).source).toBe("b { }\n\n@group g {\n  a { }\n}\n");
    });

    it("should take the last rule out of a group, and the group with it", () => {
      expect(edit("@group g {\n  // note\n\n  a { }\n}\n\nb { }\n", [{ kind: ESheetEditKind.MOVE, id: "a", index: 1, group: null }]).source).toBe("// note\n\nb { }\n\na { }\n");
    });
  });

  describe("several edits", () => {
    it("should write the edits one after the other, each into what the one before it left", () => {
      const edited = edit("a { }\n", [
        { kind: ESheetEditKind.ADD, index: 1, textdraw: createTextDraw({ id: "b", name: "b" }) },
        set("b", { outline: 1 }),
        { kind: ESheetEditKind.RENAME, id: "a", name: "first" },
        { kind: ESheetEditKind.MOVE, id: "b", index: 0 },
        set("a", { shadow: 0 }),
      ]);

      expect(edited.source).toBe("b {\n  outline: 1;\n}\n\nfirst { id: \"a\"; shadow: 0; }\n");
      expect(edited.effects).toEqual([{ kind: "adjusted", id: "a", property: "id" }]);
    });

    it("should tell the changes against the text it was given, not against a text in between", () => {
      const source = "a { shadow: 1; }\nb { shadow: 1; }\n";
      const edited = edit(source, [set("a", { shadow: 100 }), set("b", { shadow: 0 })]);

      expect(edited.changes).toEqual([{ start: 12, end: 13, text: "100" }, { start: 29, end: 30, text: "0" }]);
    });

    it("should tell of an effect once, though two edits have it", () => {
      const edited = edit("$a: 1;\nx { position: $a $a; }", [set("x", { position: { x: 2, y: 1 } }), set("x", { position: { x: 2, y: 2 } })]);

      expect(edited.effects).toEqual([{ kind: "detached", id: "x", property: "position" }]);
    });
  });

  describe("the last resort", () => {
    it("should print the whole sheet anew when a place cannot be written counted from its group, and tell", () => {
      const source = `@group g {\n  origin: 1${"0".repeat(30)} 0;\n  // a comment that is lost\n  a { }\n}\n`;
      const edited = edit(source, [set("a", { position: { x: 5, y: 5 } })]);

      expect(edited.reprinted).toBe(true);
      expect(edited.source).toBe("@group g {\n  a {\n    position: 5 5;\n  }\n}\n");
      expect(edited.changes).toEqual([{ start: 0, end: source.length, text: edited.source }]);
      expect(edited.effects).toEqual([]);
    });

    it("should stay with a sheet that was printed anew in the edits that follow", () => {
      const source = `@group g {\n  origin: 1${"0".repeat(30)} 0;\n  a { }\n}\n`;
      const edited = edit(source, [set("a", { position: { x: 5, y: 5 } }), set("a", { outline: 1 })]);

      expect(edited.reprinted).toBe(true);
      expect(edited.source).toBe("@group g {\n  a {\n    position: 5 5;\n    outline: 1;\n  }\n}\n");
    });
  });

  describe("an edit that cannot be written", () => {
    /**
     * @description
     * Write edits that are expected to be refused, and take the error
     *
     * @param source - The text of the sheet
     * @param edits - The edits
     * @returns The error
     */
    function refuse(source: string, edits: ReadonlyArray<TSheetEdit>): SheetEditError {
      const [error, edited] = editSheet(source, edits);

      invariant(isDefined(error), "the edits are refused");
      expect(edited).toBeNull();

      return error;
    }

    it("should refuse an edit that names a TextDraw the sheet does not have", () => {
      const kinds: ReadonlyArray<TSheetEdit> = [set("zz", { outline: 1 }), { kind: ESheetEditKind.REMOVE, id: "zz" }, { kind: ESheetEditKind.RENAME, id: "zz", name: "b" }, { kind: ESheetEditKind.MOVE, id: "zz", index: 0 }];

      for (const refused of kinds) {
        const error = refuse("a { }", [refused]);

        expect(error).toBeInstanceOf(SheetEditError);
        expect([error.code, error.index, error.message]).toEqual(["unknown-textdraw", 0, "The sheet has no TextDraw with the id \"zz\"."]);
      }
    });

    it("should refuse to add a TextDraw under an id the sheet has", () => {
      const error = refuse("a { }", [{ kind: ESheetEditKind.ADD, index: 0, textdraw: createTextDraw({ id: "a", name: "b" }) }]);

      expect([error.code, error.message]).toEqual(["duplicate-id", "The sheet already has a TextDraw with the id \"a\"."]);
    });

    it("should refuse a place that the order does not have", () => {
      for (const index of [-1, 2, 0.5, Number.NaN]) {
        expect(refuse("a { }", [{ kind: ESheetEditKind.ADD, index, textdraw: createTextDraw({ id: "b", name: "b" }) }]).code).toBe("index-out-of-range");
      }

      for (const index of [-1, 1, 0.5]) {
        expect(refuse("a { }", [{ kind: ESheetEditKind.MOVE, id: "a", index }]).code).toBe("index-out-of-range");
      }

      expect(refuse("a { }", [{ kind: ESheetEditKind.MOVE, id: "a", index: 3 }]).message).toBe("A TextDraw cannot be moved to place 3 of 1 TextDraws.");
      expect(refuse("a { }", [{ kind: ESheetEditKind.ADD, index: 5, textdraw: createTextDraw({ id: "b", name: "b" }) }]).message).toBe("A TextDraw cannot be added at place 5 of 1 TextDraws.");
    });

    it("should refuse a value a sheet cannot hold", () => {
      const fields: ReadonlyArray<TSheetSetFields> = [
        { shadow: Number.NaN },
        { outline: Number.POSITIVE_INFINITY },
        { position: { x: 1e39, y: 0 } },
        { color: -1 },
        { boxColor: 1.5 },
        { backgroundColor: 0x100000000 },
        { preview: { zoom: Number.NaN } },
      ];

      for (const refused of fields) {
        const error = refuse("a { }", [set("a", refused)]);

        expect([error.code, error.message]).toEqual(["invalid-value", "The fields to set for \"a\" hold a value a sheet cannot hold."]);
      }

      expect(refuse("a { }", [{ kind: ESheetEditKind.ADD, index: 0, textdraw: { ...createTextDraw({ id: "b", name: "b" }), shadow: Number.NaN } }]).message).toBe("The TextDraw \"b\" holds a value a sheet cannot hold.");
    });

    it("should tell which of the edits it refuses, and write none of them", () => {
      const error = refuse("a { }", [set("a", { outline: 1 }), set("a", { outline: 2 }), set("zz", { outline: 3 })]);

      expect(error.index).toBe(2);
    });

    it("should take an edit against what the edits before it left", () => {
      const edits: ReadonlyArray<TSheetEdit> = [{ kind: ESheetEditKind.REMOVE, id: "a" }, set("a", { outline: 1 })];

      expect(refuse("a { }", edits).index).toBe(1);
    });

    it("should tell of a group that is not there, that is there already, and that would hold nothing", () => {
      const source = "@group g {\n  a { }\n}\n\nb { }\n";
      const group = { id: "g", name: "g" };

      expect(refuse(source, [{ kind: ESheetEditKind.UNGROUP, id: "x" }])).toMatchObject({ code: "unknown-group", message: "The sheet has no group with the id \"x\"." });
      expect(refuse(source, [{ kind: ESheetEditKind.GROUP, group: { id: "n", name: "" }, groups: ["x"], textdraws: [] }]).code).toBe("unknown-group");
      expect(refuse(source, [{ kind: ESheetEditKind.GROUP, group: { id: "n", name: "" }, groups: [], textdraws: ["x"] }]).code).toBe("unknown-textdraw");
      expect(refuse(source, [{ kind: ESheetEditKind.GROUP, group, groups: [], textdraws: ["b"] }]).code).toBe("duplicate-id");
      expect(refuse(source, [{ kind: ESheetEditKind.GROUP, group: { id: "n", name: "" }, groups: [], textdraws: [] }]).code).toBe("cannot-group");
    });

    it("should tell of a TextDraw that is put into a group there is none of, or away from the group it is to be in", () => {
      const source = "@group g {\n  a { }\n}\n\nb { }\n\nc { }\n";

      expect(refuse(source, [{ kind: ESheetEditKind.ADD, index: 0, textdraw: createTextDraw({ id: "n", name: "n", group: "x" }) }]).code).toBe("unknown-group");
      expect(refuse(source, [{ kind: ESheetEditKind.ADD, index: 3, textdraw: createTextDraw({ id: "n", name: "n", group: "g" }) }])).toMatchObject({ code: "index-out-of-range", message: "Place 3 is not one of the group \"g\"." });
      expect(refuse(source, [{ kind: ESheetEditKind.MOVE, id: "b", index: 2, group: "g" }]).code).toBe("index-out-of-range");
      expect(refuse(source, [{ kind: ESheetEditKind.MOVE, id: "b", index: 2, group: "x" }]).code).toBe("unknown-group");
    });
  });

  it("should make a rule the first part of a copy, whose group said of which prefab it is and had none, and move the last one out of it", () => {
    const source = "@group buy { // mine\n  prefab: \"Buy\" \"p1\";\n\n  @group art {\n    part: \"art\";\n\n    icon {\n    }\n  }\n}\n\nb {\n}\n";
    const first = edit(source, [set("icon", { part: "icon", own: ["color"] })]);

    expect(first.source).toBe(source.replace("icon {\n", "icon {\n      part: \"icon\";\n      own: \"color\";\n"));
    expect(first.reprinted).toBe(false);
    expect(first.sheet.document.groups).toMatchObject([{ copy: { prefab: "p1" } }, { part: "art" }]);

    const last = edit("@group buy {\n  prefab: \"Buy\" \"p1\";\n  a { part: \"a\"; }\n  c { }\n}\nb { }\n", [{ kind: ESheetEditKind.MOVE, id: "a", index: 2 }]);

    expect(last.sheet.document.textdraws.map(({ group, id, part }) => [id, group, part])).toEqual([["c", "buy", undefined], ["b", null, undefined], ["a", null, undefined]]);
  });

  it("should leave everything it does not change as it is, byte for byte", () => {
    const source = "\uFEFF/* A sheet\r\n   with every oddity */\r\n$gold  :#F2C14E ;\t// gold\r\n\r\n@group   panel{origin:200,140\r\n\ttitle{text:\"Bank\";position:8,4;;color:$gold}\r\n\r\n\r\n\tdebt\r\n\t{\r\n\t\ttext : 'bad' ;\r\n\t\tcolour: red\r\n\t}\r\n}\r\n";
    const edited = edit(source, [set("title", { position: { x: 208, y: 150 } }), set("debt", { outline: 1 })]);

    expect(edited.source).toBe(source.replace("position:8,4", "position:8,10").replace("\t\tcolour: red\r\n", "\t\tcolour: red\r\n\t\toutline: 1;\r\n"));
    expect(edited.changes).toHaveLength(2);
    expect(edited.reprinted).toBe(false);
  });
});
