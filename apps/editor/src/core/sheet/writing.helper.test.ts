import type { IDocument, ITextDraw } from "@satd/model";

import type { ISheetReading, ISheetWritten } from "../types/sheet.type.ts";

import { invariant } from "@eoussama/core";
import { applySheetChanges, ESheetProperty, printSheet } from "@satd/dsl";
import { createDocument, createTextDraw, EAlignment, groupMembers, settleColors } from "@satd/model";
import { describe, expect, it } from "vitest";

import { applyChange, createDraw, drawChange, drawDocument, drawPalettes, PAINTED_SHEET, WRITTEN_SHEET } from "../../test/sheet.ts";
import { isSaid, toDocument } from "./document.helper.ts";
import { readSheet } from "./reading.helper.ts";
import { writeSteps } from "./writing.helper.ts";



/**
 * @description
 * The sheet of the reference that shows what a change of the canvas does to a text (docs/dsl.md, "Shown on a sheet")
 */
const BANK = `$gold: #F2C14E;   // the title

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

/**
 * @description
 * Write a change of a document into the text it is written as, all of it at once
 *
 * @param reading - What the text says
 * @param before - The document the text says
 * @param after - The document it is to say
 * @param typed - What the text the user typed last says, or null when the user typed none of it
 * @param touched - The ids of the TextDraws the change was made to, none unless given
 * @returns The text after that
 */
function writeSheet(reading: ISheetReading, before: IDocument, after: IDocument, typed: ISheetReading | null, touched?: ReadonlySet<string>): ISheetWritten {
  const steps = writeSteps(reading, before, after, typed, touched);
  let step = steps.next();

  while (step.done !== true) {
    step = steps.next();
  }

  return step.value;
}

/**
 * @description
 * Change the TextDraws of a text, and write that into it
 *
 * @param source - The text
 * @param change - Makes the TextDraws it is to say of the ones it says
 * @param typed - What the text the user typed last says, which is this text unless given
 * @param moved - The ids of the TextDraws the change was made to
 * @returns The text after that
 */
function write(source: string, change: (textdraws: ReadonlyArray<ITextDraw>) => ReadonlyArray<ITextDraw>, typed: ISheetReading | null = readSheet(source), moved: ReadonlyArray<string> = []): ISheetWritten {
  const reading = readSheet(source);
  const [document] = toDocument(reading, "Untitled");

  return writeSheet(reading, document, createDocument({ ...document, textdraws: change(document.textdraws) }), typed, new Set(moved));
}

/**
 * @description
 * Make the change that gives one TextDraw some fields
 *
 * @param id - The id of the TextDraw
 * @param fields - The fields
 * @returns The change
 */
function set(id: string, fields: Partial<ITextDraw>): (textdraws: ReadonlyArray<ITextDraw>) => ReadonlyArray<ITextDraw> {
  return textdraws => textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, ...fields } : textdraw);
}

describe("writing a change of the canvas into the text", () => {
  it("should change one number of a TextDraw that is dragged across, in the numbers of its group", () => {
    const { changes, reading } = write(BANK, set("title", { position: { x: 212, y: 144 } }));

    expect(reading.source).toBe(BANK.replace("8 4;", "12 4;"));
    expect(changes).toEqual([{ start: BANK.indexOf("8 4;"), end: BANK.indexOf("8 4;") + 1, text: "12" }]);
  });

  it("should write a value in the place of a name, tell that, and leave the name defined", () => {
    const { detached, reading } = write(BANK, set("title", { color: 0xFFD166FF }));

    expect(reading.source).toBe(BANK.replace("color: $gold;", "color: #FFD166FF;"));
    expect(detached).toEqual([{ name: "title", property: ESheetProperty.COLOR }]);
  });

  it("should write a new line where the rule has its lines, indented as they are", () => {
    expect(write(BANK, set("debt", { outline: 1 })).reading.source).toBe(BANK.replace("8 38; }", "8 38; outline: 1; }"));
    expect(write(BANK, set("title", { outline: 1 })).reading.source).toBe(BANK.replace("color: $gold;\n", "color: $gold;\n    outline: 1;\n"));
    expect(write("@group {\n    @group {\n        a {\n        }\n    }\n}\n", set("a", { outline: 1 })).reading.source).toContain("        a {\n            outline: 1;\n        }");
  });

  it("should take a line it wrote out again once the value is back, and leave one the user wrote", () => {
    const typed = readSheet(BANK);
    const written = write(BANK, set("debt", { useBox: true }));
    const own = "a { use-box: true; }";

    expect(write(written.reading.source, set("debt", { useBox: false }), typed).reading.source).toBe(BANK);
    expect(write(own, set("a", { useBox: false })).reading.source).toBe("a { use-box: false; }");
    expect(write(own, set("a", { useBox: false }), null).reading.source).toBe("a { }");
  });

  it("should write many TextDraws at once, each where it stands", () => {
    const { reading } = write(BANK, textdraws => textdraws.map(textdraw => ({ ...textdraw, position: { x: textdraw.position.x, y: textdraw.position.y + 1 } })));

    expect(reading.source).toBe(BANK.replace("8 4;", "8 5;").replace("8 38;", "8 39;"));
    expect(reading).toEqual(readSheet(reading.source));
  });

  it("should mend a line that cannot be read when its value is set, and leave it when another is", () => {
    const source = "a {\n  color: #F2;\n  shadow: 1;\n}\n";

    expect(write(source, set("a", { shadow: 3 })).reading.source).toBe(source.replace("1;", "3;"));
    expect(write(source, set("a", { color: 0xFF0000FF })).reading.source).toBe(source.replace("#F2;", "#FF0000FF;"));
  });

  it("should keep the size of a text whose alignment makes a place of it", () => {
    const { reading } = write("@group { origin: 100 0;\n  a { text-size: 50 20; }\n}\n", set("a", { alignment: EAlignment.CENTER }));

    expect(reading.source).toContain("a { text-size: 150 20; alignment: center; }");
    expect(reading.textdraws[0]?.textSize).toEqual({ x: 150, y: 20 });
  });

  it("should keep the size it has too while the origin its place is counted from cannot be read", () => {
    const before = readSheet("@group { origin: 100 0;\n  a { text-size: 50 20; }\n}\n");
    const [document] = toDocument(before, "");
    const half = readSheet(before.source.replace("100 0", ""));
    const after = createDocument({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, alignment: EAlignment.CENTER })) });
    const { reading, reprinted } = writeSheet(half, toDocument(half, "", { reading: before, document })[0], after, half);

    expect(reprinted).toBe(false);
    expect(reading.source).toBe("@group { origin: ;\n  a { text-size: 150 20; alignment: center; }\n}\n");
  });

  describe("of what TextDraws there are", () => {
    it("should put a new one after the last, and between two in the group they share", () => {
      const last = write(BANK, textdraws => [...textdraws, createTextDraw({ id: "close", name: "close", text: "X", position: { x: 428, y: 142 } })]);
      const middle = write(BANK, textdraws => textdraws.toSpliced(1, 0, createTextDraw({ id: "line", name: "line", group: "panel", position: { x: 208, y: 160 } })));

      expect(last.reading.source).toBe(`${BANK}\nclose {\n  text: "X";\n  position: 428 142;\n}\n`);
      expect(middle.reading.source).toContain("  }\n\n  line {\n    position: 8 20;\n  }\n\n  debt {");
    });

    it("should write several new ones one after the other, into a text with nothing in it too", () => {
      const added = [createTextDraw({ id: "a", name: "a" }), createTextDraw({ id: "b", name: "b", shadow: 0 })];

      expect(write("a { }\n", textdraws => [...textdraws, added[1]!, createTextDraw({ id: "c", name: "c" })]).reading.source).toBe("a { }\n\nb {\n  shadow: 0;\n}\n\nc {\n}\n");
      expect(write("", () => added).reading.source).toBe("a {\n}\n\nb {\n  shadow: 0;\n}\n");
      expect(write("// Note\n", () => added.slice(0, 1)).reading.source).toBe("// Note\n\na {\n}\n");
    });

    it("should take the lines of one that is deleted out, with the comment right above it", () => {
      const source = "a { }\n\n// About b.\nb {\n  shadow: 1;\n}\n\nc { }\n";

      expect(write(source, textdraws => textdraws.filter(textdraw => textdraw.id !== "b")).reading.source).toBe("a { }\n\nc { }\n");
      expect(write(BANK, textdraws => textdraws.slice(0, 1)).reading.source).toBe(BANK.replace("\n  debt { text: \"Debt: ~r~$200\"; position: 8 38; }\n", ""));
    });

    it("should put what replaces everything where the text goes on", () => {
      const { reading } = write("$gold: gold;\n\na { }\n\nb { }\n", () => [createTextDraw({ id: "c", name: "c", shadow: 1 })]);

      expect(reading.source).toBe("$gold: gold;\n\nc {\n  shadow: 1;\n}\n");
    });

    it("should move a rule as it is written, with its comment", () => {
      const source = "a { shadow: 1; }\n\n// About b.\nb {\n  shadow: (1 + 1);  // two\n}\n\nc { }\n";
      const { reading } = write(source, ([a, b, c]) => [b!, a!, c!], undefined, ["b"]);

      expect(reading.source).toBe("// About b.\nb {\n  shadow: (1 + 1);  // two\n}\n\na { shadow: 1; }\n\nc { }\n");
    });

    it("should leave a rule nobody touched where it is when another goes into its group, or out of it", () => {
      const source = "clock { }\n\n@group {\n  shadow: 1;\n\n  back { }\n\n  title { }\n}\n";
      const goIn = ([clock, back, title]: ReadonlyArray<ITextDraw>): Array<ITextDraw> => [back!, { ...clock!, group: back!.group }, title!];
      const goOut = ([clock, back, title]: ReadonlyArray<ITextDraw>): Array<ITextDraw> => [{ ...back!, group: null }, clock!, title!];

      expect(write(source, goIn, undefined, ["clock"]).reading.source).toBe("@group {\n  shadow: 1;\n\n  back { }\n\n  clock { shadow: 2; }\n\n  title { }\n}\n");
      expect(write(source, goOut, undefined, ["back"]).reading.source).toBe("back { shadow: 1; }\n\nclock { }\n\n@group {\n  shadow: 1;\n\n  title { }\n}\n");
    });

    it("should write another name, and an id only where the name gives another one", () => {
      const rename = (name: string, id: string) => (textdraws: ReadonlyArray<ITextDraw>): ReadonlyArray<ITextDraw> => textdraws.with(0, { ...textdraws[0]!, id, name });

      expect(write(BANK, rename("heading", "heading")).reading.source).toBe(BANK.replace("title {", "heading {"));
      expect(write(BANK, rename("my heading", "my heading")).reading.source).toBe(BANK.replace("title {", "\"my heading\" {"));
      expect(write(BANK, rename("heading", "title")).reading.source).toBe(BANK.replace("title {", "heading {").replace("color: $gold;\n", "color: $gold;\n    id: \"title\";\n"));
    });

    it("should write another id in the place of the one the rule has, and leave what stands around it", () => {
      const source = "a { id: \"one\"; shadow: 1; }";

      expect(write(source, ([a]) => [{ ...a!, id: "two" }]).reading.source).toBe("a { id: \"two\"; shadow: 1; }");
    });

    it("should go on telling what the user typed in a rule that has another name since", () => {
      const source = "a { use-box: true; }";
      const renamed = write(source, ([a]) => [{ ...a!, id: "b", name: "b" }]);

      expect(write(renamed.reading.source, set("b", { useBox: false }), renamed.typed).reading.source).toBe("b { use-box: false; }");
    });
  });

  it("should write the name of the document where the text has one, and nowhere when it has none", () => {
    const rename = (source: string): string => {
      const reading = readSheet(source);
      const [document] = toDocument(reading, "Untitled");

      return writeSheet(reading, document, { ...document, name: "The \"Shop\"" }, null).reading.source;
    };

    expect(rename("// Bank\n@name \"Bank\"; // ours\na { }\n")).toBe("// Bank\n@name \"The \\\"Shop\\\"\"; // ours\na { }\n");
    expect(rename("a { }\n")).toBe("a { }\n");
  });

  it("should write into a rule whose brace is missing, and leave the brace to the user", () => {
    const source = "a {\n  shadow: 1;\n\nb { }\n\nc {\n\nd { }\n";

    expect(write(source, set("a", { shadow: 3, outline: 1 })).reading.source).toBe("a {\n  shadow: 3;\n  outline: 1;\n\nb { }\n\nc {\n\nd { }\n");
    expect(write(source, set("c", { outline: 1 })).reading.source).toBe("a {\n  shadow: 1;\n\nb { }\n\nc {\n  outline: 1;\n\nd { }\n");
  });

  it("should go on telling that an id is taken when another value of its rule is set", () => {
    const { reading } = write("a { }\nb { id: \"a\"; }\n", set("b", { outline: 1 }));

    expect(reading.source).toBe("a { }\nb { id: \"a\"; outline: 1; }\n");
    expect(reading.faults).toEqual(readSheet(reading.source).faults);
    expect(reading.faults).toHaveLength(1);
  });

  it("should not take a name for written that what stands before the rule keeps from being one", () => {
    const { reading } = write("a1: 3b { }\n", textdraws => textdraws.map(textdraw => ({ ...textdraw, id: "9lives", name: "9lives" })));

    expect(readSheet(reading.source).textdraws.map(textdraw => textdraw.name)).toEqual(["9lives"]);
    expect(reading).toEqual(readSheet(reading.source));
  });

  it("should print all of the text anew when a place cannot be written in it", () => {
    const { changes, reading, reprinted } = write("@name \"\"; @group { origin: 320 0; a { } } // note", set("a", { position: { x: 1e-7, y: 0 } }));

    expect(reprinted).toBe(true);
    expect(reading.source).toBe("@group {\n  a {\n    position: 0.0000001 0;\n  }\n}\n");
    expect(changes).toHaveLength(1);
  });

  it("should take in nothing but what is grouped where a brace is too many, and leave the text as it was typed", () => {
    const reading = readSheet("// first\na { }\n}\n\n// second\nb { }\nc { }\n");
    const [document] = toDocument(reading, "Untitled");
    const written = writeSheet(reading, document, groupMembers(document, { groups: [], textdraws: ["a", "b"] }, { id: "g", name: "g" }), reading);

    expect(written.reprinted).toBe(false);
    expect(written.reading.source).toBe("}\n\n@group g {\n  // first\n  a { }\n\n  // second\n  b { }\n}\nc { }\n");
    expect(written.reading).toEqual(readSheet(written.reading.source));
  });

  it("should leave each rule its id where one writes an id that a rule above it had, and that one is called otherwise or goes", () => {
    const source = "// first\nrow { }\n\n// pasted\ncopy { id: \"row\"; shadow: 1; }\n";
    const reading = readSheet(source);
    const [document] = toDocument(reading, "Untitled");

    expect(document.textdraws.map(({ id }) => id)).toEqual(["row", "copy"]);

    const renamed = writeSheet(reading, document, { ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "row" ? { ...textdraw, id: "title", name: "title" } : textdraw) }, reading);

    expect(renamed.reprinted).toBe(false);
    expect(renamed.reading.source).toBe("// first\ntitle { }\n\n// pasted\ncopy { id: \"copy\"; shadow: 1; }\n");
    expect(renamed.reading).toEqual(readSheet(renamed.reading.source));

    const removed = writeSheet(reading, document, { ...document, textdraws: document.textdraws.slice(1) }, reading);

    expect(removed.reprinted).toBe(false);
    expect(removed.reading).toEqual(readSheet(removed.reading.source));
    expect(removed.reading.textdraws.map(({ id }) => id)).toEqual(["copy"]);
  });

  it("should not go by what a rule was where the id it writes is told by a named value, or is given to one above it", () => {
    // The last writes an id that was not refused but cannot be read.
    for (const source of ["$id: \"row\";\nrow { }\ncopy { id: $id; }\n", "row { }\nrow { }\ncopy { id: \"title\"; }\n", "row { id: \"row\":; }\n"]) {
      const reading = readSheet(source);
      const [document] = toDocument(reading, "Untitled");
      const [first, ...others] = document.textdraws;

      invariant(first !== undefined, "the text has a rule");

      const after = { ...document, textdraws: [{ ...first, id: "title", name: "title" }, ...others.map(textdraw => textdraw.id === "title" ? { ...textdraw, id: "copy" } : textdraw)] };
      const written = writeSheet(reading, document, after, reading);

      expect(written.reading).toEqual(readSheet(written.reading.source));
      expect(isSaid(written.reading, after)).toBe(true);
    }
  });

  it("should print all of the text anew when what moves away leaves the braces of others to close something else", () => {
    // The rule that was pasted into the other one closed it. Without it the brace at the end of that one closes it again, and no longer the group.
    const reading = readSheet("@group g {\n  a { tex\nnew { }\nt: \"A\"; }\n  b { }\n}\nc { }\n");
    const [document] = toDocument(reading, "Untitled");
    const [first, second, ...others] = document.textdraws;

    invariant(first !== undefined && second !== undefined, "the text has the two rules");
    expect(document.textdraws.map(textdraw => [textdraw.id, textdraw.group])).toEqual([["a", "g"], ["new", "g"], ["b", null], ["c", null]]);

    const after = { ...document, textdraws: [second, first, ...others] };
    const written = writeSheet(reading, document, after, reading);

    expect(written.reprinted).toBe(true);
    expect(isSaid(readSheet(written.reading.source), after)).toBe(true);
  });

  it("should say the document it is given and leave the rest as it was typed, whatever is done to it and however broken it is", () => {
    let reprints = 0;

    for (let seed = 1; seed <= 80; seed++) {
      const draw = createDraw(seed);
      const typed = readSheet(applyChange(WRITTEN_SHEET, seed % 2 === 0 ? drawChange(draw, WRITTEN_SHEET) : { start: 0, end: 0, text: "" }));
      let [reading, [document]] = [typed, toDocument(typed, "Untitled")];

      for (let step = 0; step < 3; step++) {
        const after = drawDocument(draw, drawDocument(draw, document, `a${step}`), `b${step}`);
        const written = writeSheet(reading, document, after, typed);
        const whole = readSheet(written.reading.source);

        expect(applySheetChanges(reading.source, written.changes), `seed ${seed}, step ${step}`).toBe(whole.source);
        expect(written.reading, `seed ${seed}, step ${step}`).toEqual(whole);
        expect(isSaid(whole, after), `seed ${seed}, step ${step}`).toBe(true);

        reprints += written.reprinted ? 1 : 0;
        [reading, document] = [written.reading, after];
      }
    }

    expect(reprints).toBeLessThan(2);
  });

  it("should say the document it is given with the palettes it has, whatever becomes of them and of what follows them", () => {
    let reprints = 0;

    for (let seed = 1; seed <= 25; seed++) {
      const draw = createDraw(seed);
      const typed = readSheet(applyChange(PAINTED_SHEET, seed % 2 === 0 ? drawChange(draw, PAINTED_SHEET) : { start: 0, end: 0, text: "" }));
      let [reading, [document]] = [typed, toDocument(typed, "Untitled")];

      for (let step = 0; step < 3; step++) {
        const painted = drawPalettes(draw, drawPalettes(draw, document, `a${step}`), `b${step}`);
        const after = settleColors(painted, step === 1 ? drawDocument(draw, painted, `c${step}`) : painted);
        const written = writeSheet(reading, document, after, typed);
        const whole = readSheet(written.reading.source);
        const context = `seed ${seed}, step ${step}, ${reading.source}\n--- gives\n${whole.source}`;

        expect(applySheetChanges(reading.source, written.changes), context).toBe(whole.source);
        expect(written.reading, context).toEqual(whole);
        expect(isSaid(whole, after), context).toBe(true);

        reprints += written.reprinted ? 1 : 0;
        [reading, document] = [written.reading, after];
      }
    }

    expect(reprints).toBeLessThan(2);
  });

  it("should take a step for each TextDraw that changed, so that thousands need not be written at once", () => {
    const document = createDocument({ name: "", textdraws: Array.from({ length: 20 }, (_, index) => createTextDraw({ id: `a${index}`, name: `a${index}` })) });
    const after = createDocument({ name: "", textdraws: document.textdraws.map(textdraw => ({ ...textdraw, shadow: 1 })) });

    expect([...writeSteps(readSheet(printSheet(document)), document, after, null)]).toHaveLength(20);
  });
});
