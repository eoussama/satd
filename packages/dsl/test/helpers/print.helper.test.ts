import type { IDocument, IPalette, ITextDraw } from "@satd/model";

import { createDocument, createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont, EScope, parseDocument, serializeDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { printSheet, printSheetPalette } from "../../src/helpers/print.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



/**
 * @description
 * Print the sheet of some TextDraws, in a document with no name
 *
 * @param textdraws - The TextDraws
 * @returns The sheet
 */
function print(...textdraws: ReadonlyArray<ITextDraw>): string {
  return printSheet(createDocument({ name: "", textdraws }));
}

/**
 * @description
 * A TextDraw that differs from the defaults in every field
 */
const CUSTOM: ITextDraw = createTextDraw({
  id: "k1",
  name: "button",
  scope: EScope.PLAYER,
  text: "~r~Go",
  position: { x: 320, y: 380 },
  letterSize: { x: 0.3, y: 1.2 },
  textSize: { x: 16, y: 220 },
  alignment: EAlignment.CENTER,
  color: 0xFF8800FF,
  useBox: true,
  boxColor: 0x00000096,
  shadow: 0,
  outline: 1,
  backgroundColor: 0x11223344,
  font: EFont.PRICEDOWN,
  proportional: false,
  selectable: true,
  preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 0.9, vehicleColors: [6, 1] },
});

describe("printSheet", () => {
  it("should print a document with no name and no TextDraw as the empty text", () => {
    expect(printSheet(createDocument({ name: "" }))).toBe("");
  });

  it("should print the name of the document first, when it has one", () => {
    expect(printSheet(createDocument({ name: "Bank" }))).toBe("@name \"Bank\";\n");
    expect(printSheet(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }))).toBe("@name \"Bank\";\n\na {\n}\n");
    expect(printSheet(createDocument({ name: "say \"hi\"\n" }))).toBe("@name \"say \\\"hi\\\"\\n\";\n");
  });

  it("should print a TextDraw with nothing to declare as its name and two braces", () => {
    expect(print(createTextDraw({ id: "a", name: "a" }))).toBe("a {\n}\n");
  });

  it("should print one rule for each TextDraw, in order, with a blank line between rules", () => {
    expect(print(createTextDraw({ id: "a", name: "a" }), createTextDraw({ id: "b", name: "b", outline: 1 }), createTextDraw({ id: "c", name: "c" }))).toBe("a {\n}\n\nb {\n  outline: 1;\n}\n\nc {\n}\n");
  });

  it("should print every property that differs from the defaults, in the order of the fields", () => {
    expect(print(CUSTOM)).toBe([
      "button {",
      "  id: \"k1\";",
      "  scope: player;",
      "  text: \"~r~Go\";",
      "  position: 320 380;",
      "  letter-size: 0.3 1.2;",
      "  text-size: 16 220;",
      "  alignment: center;",
      "  color: #FF8800FF;",
      "  use-box: true;",
      "  box-color: #00000096;",
      "  shadow: 0;",
      "  outline: 1;",
      "  background-color: #11223344;",
      "  font: 3;",
      "  proportional: false;",
      "  selectable: true;",
      "  preview-model: 411;",
      "  preview-rotation: -16 0 -55;",
      "  preview-zoom: 0.9;",
      "  preview-vehicle-colors: 6 1;",
      "}",
      "",
    ].join("\n"));
  });

  it("should print the palettes under the name, each whole, and what follows a color of one as its name", () => {
    const palettes: ReadonlyArray<IPalette> = [
      { id: "p1", name: "Los Santos", colors: [{ id: "c1", name: "gold", color: 0xF2C14EFF }, { id: "c2", name: "text", color: DEFAULT_TEXTDRAW.color }] },
      { id: "p2", name: "Empty", colors: [] },
      { id: "p3", name: "Shop", colors: [{ id: "c1", name: "gold", color: 0x112233FF }] },
    ];

    const a = createTextDraw({
      id: "a",
      name: "a",
      color: DEFAULT_TEXTDRAW.color,
      boxColor: 0xF2C14EE0,
      backgroundColor: 0x112233FF,
      named: { color: { palette: "p1", color: "c2" }, boxColor: { palette: "p1", color: "c1", alpha: 0xE0 }, backgroundColor: { palette: "p3", color: "c1" } },
    });

    expect(printSheet(createDocument({ name: "Bank", palettes, textdraws: [a] }))).toBe([
      "@name \"Bank\";",
      "",
      "@palette \"Los Santos\" {",
      "  $gold: #F2C14EFF;",
      "  $text: #E1E1E1FF;",
      "}",
      "",
      "@palette Empty {",
      "}",
      "",
      "@palette Shop {",
      "  $gold: #112233FF;",
      "}",
      "",
      "a {",
      "  color: $text;",
      "  box-color: $Los_Santos.gold 224;",
      "  background-color: $Shop.gold;",
      "}",
      "",
    ].join("\n"));
    expect(printSheet(createDocument({ name: "", palettes: palettes.slice(1, 2) }))).toBe("@palette Empty {\n}\n");
    expect(printSheetPalette({ name: "a b", colors: [] })).toEqual(["@palette \"a b\" {", "}"]);
  });

  it("should print the number of a color that does not have what it says it follows", () => {
    const palettes = [{ id: "p", name: "a", colors: [{ id: "x", name: "x", color: 0xFF }] }];
    const print = (color: number, named: { readonly palette: string; readonly color: string }): string | undefined => printSheet(createDocument({ name: "", palettes, textdraws: [{ ...createTextDraw({ id: "b", name: "b" }), color, named: { color: named } }] })).split("\n")[5];

    expect(print(0xFF, { palette: "p", color: "x" })).toBe("  color: $x;");
    expect(print(0x11, { palette: "p", color: "x" })).toBe("  color: #00000011;");
    expect(print(0x11, { palette: "p", color: "y" })).toBe("  color: #00000011;");
    expect(print(0x11, { palette: "q", color: "x" })).toBe("  color: #00000011;");
  });

  it("should print a property with two or three numbers whole when any of them differs", () => {
    expect(print(createTextDraw({ id: "a", name: "a", position: { x: 0, y: 5 }, letterSize: { x: 0.48, y: 2 }, preview: { rotation: { x: 0, y: 0, z: 9 }, vehicleColors: [-1, 3] } }))).toBe("a {\n  position: 0 5;\n  letter-size: 0.48 2;\n  preview-rotation: 0 0 9;\n  preview-vehicle-colors: -1 3;\n}\n");
  });

  it("should not print a property that is written as its default is", () => {
    expect(print(createTextDraw({ id: "a", name: "a", ...DEFAULT_TEXTDRAW }))).toBe("a {\n}\n");
    expect(print({ ...createTextDraw({ id: "a", name: "a" }), letterSize: { x: 0.48, y: 1.12 }, shadow: 2 })).toBe("a {\n}\n");
  });

  it("should print a float as the float32 it is held as, though it is given as another number", () => {
    expect(print({ ...createTextDraw({ id: "a", name: "a" }), position: { x: 236.3, y: 0.1 } })).toBe("a {\n  position: 236.3 0.1;\n}\n");
  });

  it("should print every zero without a sign", () => {
    expect(print({ ...createTextDraw({ id: "a", name: "a" }), shadow: -0, outline: -0, position: { x: -0, y: -0 } })).toBe("a {\n  shadow: 0;\n}\n");
  });

  it("should print a number in full, with no exponent", () => {
    expect(print(createTextDraw({ id: "a", name: "a", shadow: 1e21, outline: 1e-7, position: { x: 1e-7, y: 3.4e38 } }))).toBe(`a {\n  position: 0.0000001 34${"0".repeat(37)};\n  shadow: 1${"0".repeat(21)};\n  outline: 0.0000001;\n}\n`);
  });

  it("should print a name that is a word as it is, and any other as a text", () => {
    expect(print(createTextDraw({ id: "my-row_2", name: "my-row_2" }))).toBe("my-row_2 {\n}\n");
    expect(print(createTextDraw({ id: "my row", name: "my row" }))).toBe("\"my row\" {\n}\n");
    expect(print(createTextDraw({ id: "", name: "" }))).toBe("\"\" {\n}\n");
    expect(print(createTextDraw({ id: "2nd", name: "2nd" }))).toBe("\"2nd\" {\n}\n");
  });

  it("should leave out an id that the name gives", () => {
    expect(print(createTextDraw({ id: "row", name: "row" }), createTextDraw({ id: "row#2", name: "row" }), createTextDraw({ id: "row#3", name: "row" }))).toBe("row {\n}\n\nrow {\n}\n\nrow {\n}\n");
  });

  it("should print an id that the name does not give", () => {
    expect(print(createTextDraw({ id: "0123456789abcdef0123456789abcdef", name: "title" }))).toBe("title {\n  id: \"0123456789abcdef0123456789abcdef\";\n}\n");
    expect(print(createTextDraw({ id: "row#2", name: "row" }))).toBe("row {\n  id: \"row#2\";\n}\n");
    expect(print(createTextDraw({ id: "b", name: "a" }), createTextDraw({ id: "a", name: "a" }))).toBe("a {\n  id: \"b\";\n}\n\na {\n}\n");
  });

  it("should work out the id a name gives from the ids above, written or not", () => {
    expect(print(createTextDraw({ id: "row", name: "first" }), createTextDraw({ id: "row#2", name: "row" }), createTextDraw({ id: "row", name: "x" }))).toBe("first {\n  id: \"row\";\n}\n\nrow {\n}\n\nx {\n  id: \"row\";\n}\n");
  });

  it("should print a text with its escapes", () => {
    expect(print(createTextDraw({ id: "a", name: "a", text: "~r~Sprint ~w~(~k~~PED_SPRINT~) \"El Niño\" C:\\" }))).toBe("a {\n  text: \"~r~Sprint ~w~(~k~~PED_SPRINT~) \\\"El Niño\\\" C:\\\\\";\n}\n");
    expect(print(createTextDraw({ id: "a", name: "a", text: "" }))).toBe("a {\n  text: \"\";\n}\n");
    expect(print(createTextDraw({ id: "a", name: "a", text: "\uE0B0\n" }))).toBe("a {\n  text: \"\\u{E0B0}\\n\";\n}\n");
  });

  it("should end every line with a line feed, and the text with one", () => {
    const printed = print(CUSTOM, CUSTOM);

    expect(printed).not.toContain("\r");
    expect(printed.endsWith("}\n")).toBe(true);
    expect(printed.endsWith("\n\n")).toBe(false);
  });

  it("should print one text for one document, however often", () => {
    const document = createDocument({ name: "Menu", textdraws: [CUSTOM] });
    const [, copy] = parseDocument(serializeDocument(document));

    expect(printSheet(document)).toBe(printSheet(document));
    expect(printSheet(copy ?? createDocument({ name: "" }))).toBe(printSheet(document));
  });

  it("should leave the document it is given alone", () => {
    const document = createDocument({ name: "Menu", textdraws: [CUSTOM] });
    const [, copy] = parseDocument(serializeDocument(document));

    printSheet(document);

    expect(document).toEqual(copy);
  });

  describe("read back", () => {
    it("should give the document back, field for field, with no problem", () => {
      const document = createDocument({
        name: "Menu \"one\"",
        textdraws: [
          CUSTOM,
          createTextDraw({ id: "row", name: "row" }),
          createTextDraw({ id: "row#2", name: "row", text: "\uD800 half \u0000 \u007F \u00A0 \uFEFF // not a comment" }),
          createTextDraw({ id: "odd id", name: "x y", shadow: 1.5, outline: 300, position: { x: 1e-7, y: 3.4e38 }, preview: { model: 1e21, vehicleColors: [5e-324, -1e300] } }),
          createTextDraw({ id: "", name: "", color: 0, boxColor: 0xFFFFFFFF, backgroundColor: 1 }),
          createTextDraw({ id: "row#9", name: "row#2" }),
        ],
      });
      const { document: read, problems } = parseSheet(printSheet(document));

      expect(problems).toEqual([]);
      expect(read).toEqual(document);
    });

    it("should give back each font, each alignment and each scope", () => {
      for (const font of Object.values(EFont)) {
        for (const alignment of Object.values(EAlignment)) {
          for (const scope of Object.values(EScope)) {
            const document = createDocument({ name: "", textdraws: [createTextDraw({ id: "a", name: "a", font, alignment, scope })] });

            expect(parseSheet(printSheet(document)).document).toEqual(document);
          }
        }
      }
    });

    it("should print the same text again from what it reads", () => {
      const printed = printSheet(createDocument({ name: "Menu", textdraws: [CUSTOM, createTextDraw({ id: "row", name: "row" }), createTextDraw({ id: "x", name: "row" })] }));

      expect(printSheet(parseSheet(printed).document)).toBe(printed);
    });

    it("should give back a document that the model's own text gives back", () => {
      const document: IDocument = createDocument({ name: "", textdraws: [{ ...createTextDraw({ id: "a", name: "a" }), shadow: -0, color: 0 }] });
      const [, saved] = parseDocument(serializeDocument(document));

      expect(parseSheet(printSheet(document)).document).toEqual(saved);
    });

    it("should give back a TextDraw that is created with a zero that has a sign in each of its numbers", () => {
      const textdraw = createTextDraw({
        id: "a",
        name: "a",
        position: { x: -0, y: -0 },
        letterSize: { x: -0, y: -0 },
        textSize: { x: -0, y: -0 },
        color: -0,
        boxColor: -0,
        shadow: -0,
        outline: -0,
        backgroundColor: -0,
        preview: { model: -0, rotation: { x: -0, y: -0, z: -0 }, zoom: -0, vehicleColors: [-0, -0] },
      });
      const document = createDocument({ name: "", textdraws: [textdraw] });
      const { document: read, problems } = parseSheet(printSheet(document));

      expect(problems).toEqual([]);
      expect(read).toEqual(document);
    });

    it("should give back a document the model reads from a text that writes every zero with a sign", () => {
      const written = serializeDocument(createDocument({ name: "", textdraws: [CUSTOM, createTextDraw({ id: "a", name: "a", color: 0, boxColor: 0, backgroundColor: 0, outline: 0, preview: { vehicleColors: [0, 0] } })] }));
      const signed = written.replace(/(?<![\d.-])0(?![\d.])/g, "-0");
      const [error, document] = parseDocument(signed);
      const { document: read, problems } = parseSheet(printSheet(document ?? createDocument({ name: "" })));

      expect(signed.split("-0")).toHaveLength(16);
      expect(error).toBeNull();
      expect(problems).toEqual([]);
      expect(read).toEqual(document);
      expect(parseDocument(serializeDocument(read))).toEqual([null, document]);
    });
  });

  describe("a document the model would not accept", () => {
    it("should never throw, and print what a sheet cannot hold as the number it is", () => {
      const broken = { ...createTextDraw({ id: "a", name: "a" }), shadow: Number.NaN, outline: Number.POSITIVE_INFINITY, color: 1.5, boxColor: -1, backgroundColor: 0x100000000 };

      expect(print(broken)).toBe("a {\n  color: 1.5;\n  box-color: -1;\n  shadow: NaN;\n  outline: Infinity;\n  background-color: 4294967296;\n}\n");
    });

    it("should print a font, an alignment and a scope there is none of as their number", () => {
      const broken = { ...createTextDraw({ id: "a", name: "a" }), font: 9, alignment: 0, scope: 7 } as unknown as ITextDraw;

      expect(print(broken)).toBe("a {\n  scope: 7;\n  alignment: 0;\n  font: 9;\n}\n");
    });

    it("should print what reading it back reports", () => {
      const broken = { ...createTextDraw({ id: "a", name: "a" }), shadow: Number.NaN, color: 1.5, position: { x: Number.POSITIVE_INFINITY, y: 0 }, font: 9 } as unknown as ITextDraw;
      const { document, problems } = parseSheet(print(broken));

      expect(problems.map(problem => problem.code)).toEqual(["invalid-value", "invalid-value", "invalid-value", "invalid-value"]);
      expect(document.textdraws).toEqual([createTextDraw({ id: "a", name: "a" })]);
    });

    it("should print two TextDraws with one id, of which reading it back tells", () => {
      const printed = print(createTextDraw({ id: "x", name: "a" }), createTextDraw({ id: "x", name: "b" }));

      expect(printed).toBe("a {\n  id: \"x\";\n}\n\nb {\n  id: \"x\";\n}\n");
      expect(parseSheet(printed).problems.map(problem => problem.code)).toEqual(["duplicate-id"]);
    });
  });
});
