import type { IDocument, IPiece } from "@satd/model";

import { createDocument, createPieceValues, createTextDraw, EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { writeSheetCopies } from "../../src/helpers/copy.helper.ts";
import { printSheet } from "../../src/helpers/print.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



/**
 * @description
 * The lines that say of a group that it is a button, but for what it is set to
 */
const LINES = ["piece: button 1;", "piece-place: 200 140 80 24;", "piece-screen: 1920 1080;"];

/**
 * @description
 * Say of a group what comes ready-made
 *
 * @param change - What is not as on a button of the usual size
 * @returns What it says
 */
function toPiece(change: Partial<IPiece> = {}): IPiece {
  const { kind = EPieceKind.BUTTON } = change;

  return { kind, version: 1, place: { x: 200, y: 140 }, size: { x: 80, y: 24 }, screen: { width: 1920, height: 1080 }, values: createPieceValues(kind), without: [], isArranged: false, ...change };
}

/**
 * @description
 * Make a document with something ready-made in it
 *
 * @param piece - What its group says
 * @returns The document
 */
function toDocument(piece: IPiece): IDocument {
  return createDocument({
    name: "",
    textdraws: [createTextDraw({ id: "buy_fill", name: "buy_fill", group: "Buy", part: "button_fill" }), createTextDraw({ id: "buy_label", name: "buy_label", text: "Buy", group: "Buy", part: "button_label", own: ["outline"], outline: 1 })],
    groups: [{ id: "Buy", name: "Buy", group: null, piece }],
  });
}

/**
 * @description
 * Read what the group of a text says it is that has some lines on top
 *
 * @param lines - The lines
 * @returns What it says, and what is wrong with the text
 */
function read(...lines: ReadonlyArray<string>): readonly [piece: IPiece | undefined, problems: ReadonlyArray<string>] {
  const { document, problems } = parseSheet(`@group Buy {\n${lines.join("\n")}\n\n  a {\n    part: "button_fill";\n  }\n}\n`);

  return [document.groups[0]?.piece, problems.map(({ message }) => message)];
}

/**
 * @description
 * Read what the group of a text says it is whose colors can follow those of a palette
 *
 * @param settings - The line that says what it is set to
 * @param definitions - What stands above the group besides the palette
 * @returns What it says, and what is wrong with the text
 */
function paint(settings: string, ...definitions: ReadonlyArray<string>): readonly [piece: IPiece | undefined, problems: ReadonlyArray<string>] {
  const { document, problems } = parseSheet(`@palette Shop {\n  $gold: #F2C14E;\n  $ink: #10141F;\n}\n${definitions.join("\n")}\n@group Buy {\n${LINES.join("\n")}\n${settings}\n\n  a {\n    part: "button_fill";\n  }\n}\n`);

  return [document.groups[0]?.piece, problems.map(({ message }) => message)];
}

const PRINTED = `@group Buy {
  piece: button 1;
  piece-place: 200 140 80 24;
  piece-screen: 1920 1080;
  piece-settings: "text" "Button" "text-color" #FFFFFFFF "color" #2F7DEBFF "corner" 6;

  buy_fill {
    part: "button_fill";
  }

  buy_label {
    part: "button_label";
    own: "outline";
    text: "Buy";
    outline: 1;
  }
}
`;

describe("what comes ready-made in a sheet", () => {
  it("should be printed with what it is laid out from on top", () => {
    expect(printSheet(toDocument(toPiece()))).toBe(PRINTED);
    expect(printSheet(toDocument(toPiece({ without: ["button_sides", "button_top_left"], isArranged: true })))).toContain("\"corner\" 6;\n  piece-without: \"button_sides, button_top_left\";\n  piece-arranged: true;\n\n");
  });

  it("should be the very same when the print is read, of each kind and with odd values", () => {
    const pieces = [
      ...Object.values(EPieceKind).map(kind => toPiece({ kind })),
      toPiece({ values: { ...toPiece().values, text: "Say \"hi\" ~n~ \\ ;}", corner: 0.1 } }),
      toPiece({ kind: EPieceKind.RADIAL, values: { ...createPieceValues(EPieceKind.RADIAL), "dots": "smooth", "text": "", "text-kind": "own", "full": 33.3 } }),
      toPiece({ place: { x: Math.fround(-12.3), y: Math.fround(0.1) }, size: { x: Math.fround(66.6), y: 1 }, without: ["a,b"], isArranged: true }),
    ];

    for (const piece of pieces) {
      const sheet = parseSheet(printSheet(toDocument(piece)));

      expect(sheet.problems).toEqual([]);
      expect(sheet.document).toEqual(toDocument(piece));
    }
  });

  it("should start with what a setting starts as that is not written, and take a color and a choice as they are written elsewhere", () => {
    expect(read(...LINES)).toEqual([toPiece(), []]);
    expect(read(...LINES, "piece-settings: \"color\" red \"corner\" ((2 + 1) * 2);")[0]?.values).toMatchObject({ color: 0xFF0000FF, corner: 6, text: "Button" });
    expect(read("piece: bar 1;", ...LINES.slice(1), "piece-settings: \"direction\" up \"full\" 5;")).toMatchObject([{ values: { direction: "up", full: 5 } }, []]);
  });

  it("should be a plain group that does not say what it is, where, or for which screen", () => {
    for (const place of [0, 1, 2]) {
      expect(read(...LINES.toSpliced(place, 1))).toEqual([undefined, []]);
    }

    expect(read(LINES[0]!, "piece-place: 200 140 0 24;", LINES[2]!)).toEqual([undefined, []]);
  });

  it("should tell of what cannot be read, and take the rest", () => {
    expect(read("piece: buton 1;", ...LINES.slice(1))).toEqual([undefined, ["piece takes panel, button, frame, gradient, bar, radial or window. Did you mean button?"]]);
    expect(read("piece: button 2;", ...LINES.slice(1))).toEqual([undefined, ["The second value of piece is the version of its recipe, and 2 is none there is. The latest is 1."]]);
    expect(read(...LINES, "piece-settings: \"cornr\" 3 \"color\" #112233FF;")).toMatchObject([{ values: { color: 0x112233FF, corner: 6 } }, ["Nothing ready-made has a setting called \"cornr\". Did you mean \"corner\"?"]]);
    expect(read(...LINES, "piece-settings: \"corner\" 999 \"color\" 5 \"text\" \"Buy\";")).toMatchObject([{ values: { color: 0x2F7DEBFF, corner: 6, text: "Buy" } }, ["\"corner\" takes a number from 0 to 224. This is not one: 999.", "\"color\" takes a color, written #RRGGBB or #RRGGBBAA. This is not one: 5."]]);
    expect(read(...LINES, "piece-settings: \"dots\" 9;")[1]).toEqual(["\"dots\" takes 8, 12, 16, 20, 24, 32, 40 or \"smooth\". This is not one: 9."]);
    expect(read(...LINES, "piece-settings: \"corner\";")).toEqual([toPiece(), ["piece-settings takes what each setting is set to after its name, and nothing follows the last."]]);
    expect(read(...LINES, "piece-settings: corner 3;")[1]).toEqual(["piece-settings takes the name of a setting between double quotes and what it is set to after it, and corner is a word."]);
    expect(parseSheet("a {\n  piece: button 1;\n}\n").problems.map(({ message }) => message)).toEqual(["Only a group is ready-made, and has piece."]);
  });

  it("should have a color follow one of a palette by its name, with an alpha of its own behind it or without, among whatever else it is set to", () => {
    const values = { ...toPiece().values, "color": 0x10141F80, "text-color": 0xF2C14EFF };
    const named = { "text-color": { palette: "Shop", color: "gold" }, "color": { palette: "Shop", color: "ink", alpha: 128 } };

    expect(paint("piece-settings: \"color\" $ink 128 \"corner\" 6, \"text-color\" $Shop.gold;")).toEqual([toPiece({ values, named }), []]);
    expect(paint("piece-settings: \"color\" $ink $half \"text-color\" $gold;", "$half: 128;")).toEqual([toPiece({ values, named }), []]);
    expect(paint("piece-settings: \"color\" $ink \"color\" #112233FF;")[0]?.named).toBeUndefined();
    expect(paint("piece-settings: \"color\" $plain;", "$plain: #112233;")[0]).toEqual(toPiece({ values: { ...toPiece().values, color: 0x112233FF } }));
  });

  it("should tell of an alpha that is none, or behind a color of no palette, and read what comes after it", () => {
    const rest = { "text-color": 0x000000FF };

    expect(paint("piece-settings: \"color\" #112233FF 128 \"text-color\" #000;")).toMatchObject([{ values: { ...rest, color: 0x112233FF } }, ["Only a color of a palette takes an alpha of its own. Write it in the last two digits."]]);
    expect(paint("piece-settings: \"color\" $gold 999 \"text-color\" #000;")).toMatchObject([{ values: { ...rest, color: 0x2F7DEBFF } }, ["An alpha is a whole number from 0 to 255, and 999 is none."]]);
    expect(paint("piece-settings: \"color\" $nothing 9 \"text-color\" #000;")).toMatchObject([{ values: rest }, ["Nothing defines $nothing."]]);
    expect(paint("piece-settings: \"colr\" $gold 9 \"text-color\" #000;")).toMatchObject([{ values: rest }, ["Nothing ready-made has a setting called \"colr\". Did you mean \"color\"?"]]);
    expect(paint("piece-settings: \"corner\" $gold \"text-color\" #000;")).toMatchObject([{ values: { ...rest, corner: 6 } }, ["\"corner\" takes a number from 0 to 224. This is not one: $gold."]]);
    expect(paint("piece-settings: \"color\" $gold 9")[0]?.named).toEqual({ color: { palette: "Shop", color: "gold", alpha: 9 } });
  });

  it("should be the very same when the print is read, what its colors follow as well, and be the number where that is another", () => {
    const palettes = [{ id: "Shop", name: "Shop", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0x10141FFF }] }, { id: "Bank", name: "Bank", colors: [{ id: "gold", name: "gold", color: 0xD4AF37FF }] }];
    const piece = toPiece({ values: { ...toPiece().values, "color": 0xD4AF3700, "text-color": 0x10141FFF }, named: { "text-color": { palette: "Shop", color: "ink" }, "color": { palette: "Bank", color: "gold", alpha: 0 } } });
    const document = { ...toDocument(piece), palettes };
    const printed = printSheet(document);

    expect(printed).toContain("piece-settings: \"text\" \"Button\" \"text-color\" $ink \"color\" $Bank.gold 0 \"corner\" 6;");
    expect(parseSheet(printed)).toMatchObject({ document, problems: [] });
    expect(printSheet({ ...document, groups: [{ ...document.groups[0]!, piece: { ...piece, values: { ...piece.values, color: 0x112233FF } } }] })).toContain("\"text-color\" $ink \"color\" #112233FF \"corner\"");
  });

  it("should count what is written last, and nothing of the line before it", () => {
    expect(read(...LINES, "piece-settings: \"text\" \"One\" \"corner\" 1;", "piece-settings: \"corner\" 2;")[0]?.values).toMatchObject({ text: "Button", corner: 2 });
  });

  it("should follow nothing where it is a copy of a prefab too", () => {
    const { groups } = parseSheet(`@group Buy {\n  prefab: "Buy" "p1";\n  ${LINES.join("\n  ")}\n\n  a {\n    part: "a";\n  }\n}\n`).document;

    expect([groups[0]?.copy?.prefab, groups[0]?.piece]).toEqual(["p1", undefined]);
  });

  it("should be replaced where it changed alone, and be taken out again", () => {
    const write = (source: string, piece?: IPiece): string => applySheetChanges(source, writeSheetCopies(source, parseSheet(source).outline, { groups: [{ id: "Buy", name: "Buy", group: null, ...piece === undefined ? null : { piece } }] }));
    const source = PRINTED.replace("  piece-screen", "  // Kept\n  piece-screen");
    const changed = write(source, toPiece({ values: { ...toPiece().values, corner: 3 }, isArranged: true }));

    expect(changed).toBe(source.replace("\"corner\" 6;", "\"corner\" 3;\n  piece-arranged: true;"));
    expect(write(PRINTED)).toBe(PRINTED.replace(/ {2}piece[^\n]*\n/g, "").replace("{\n\n", "{\n"));
    expect(write(write(PRINTED), toPiece())).toBe(PRINTED);
  });

  it("should have what it is set to replaced value by value, and leave each that stays as it was written", () => {
    const write = (settings: string, piece: Partial<IPiece>): string => {
      const source = `@palette Shop {\n  $gold: #F2C14E;\n}\n\n$r: 3;\n\n@group Buy {\n  ${LINES.join("\n  ")}\n  ${settings}\n\n  a {\n    part: "button_fill";\n  }\n}\n`;
      const { document, outline } = parseSheet(source);
      const known = document.groups[0]!.piece!;
      const text = applySheetChanges(source, writeSheetCopies(source, outline, { groups: [{ ...document.groups[0]!, piece: { ...known, ...piece, values: { ...known.values, ...piece.values } } }] }));

      expect(parseSheet(text).document.groups[0]?.piece?.values).toEqual({ ...known.values, ...piece.values });

      return text.split("\n").find(line => line.includes("piece-settings"))!.trim();
    };
    const [gold, half] = [{ palette: "Shop", color: "gold" }, { palette: "Shop", color: "gold", alpha: 128 }];

    expect(write("piece-settings: \"corner\" $r, \"color\" #F00; // round", { values: { color: 0x00FF00FF } })).toBe("piece-settings: \"corner\" $r, \"color\" #00FF00FF; // round");
    expect(write("piece-settings: \"color\" #F00 \"corner\" $r;", { named: { color: half }, values: { color: 0xF2C14E80 } })).toBe("piece-settings: \"color\" $gold 128 \"corner\" $r;");
    expect(write("piece-settings: \"color\" $Shop.gold 128 \"corner\" $r;", { named: { color: gold }, values: { color: 0xF2C14EFF } })).toBe("piece-settings: \"color\" $gold \"corner\" $r;");
    expect(write("piece-settings: \"color\" $Shop.gold 128 \"corner\" $r;", { values: { corner: 4 } })).toBe("piece-settings: \"color\" $Shop.gold 128 \"corner\" 4;");
    expect(write("piece-settings: \"color\" $gold;", { named: { "color": gold, "text-color": gold }, values: { "text": "Buy", "text-color": 0xF2C14EFF } })).toBe("piece-settings: \"color\" $gold \"text\" \"Buy\" \"text-color\" $gold;");
    // One that says something twice, or that cannot be read, or that its kind has not, is written as it would be printed.
    expect(write("piece-settings: \"full\" 9 \"corner\" 2;", { values: { corner: 4 } })).toBe("piece-settings: \"text\" \"Button\" \"text-color\" #FFFFFFFF \"color\" #2F7DEBFF \"corner\" 4;");
    expect(write("piece-settings: \"corner\" 1 \"corner\" $r;", { values: { corner: 4 } })).toBe("piece-settings: \"text\" \"Button\" \"text-color\" #FFFFFFFF \"color\" #2F7DEBFF \"corner\" 4;");
  });
});

describe("a group that only says a part of what makes it ready-made", () => {
  it("should be told of where its first line stands, for nothing of it is drawn", () => {
    for (const lines of [LINES.slice(0, 1), LINES.slice(1), LINES.slice(0, 2)]) {
      const { document, problems } = parseSheet(`@group buy {\n  ${lines.join("\n  ")}\n}\n`);

      expect(document.textdraws).toEqual([]);
      expect(problems).toMatchObject([{ code: "incomplete-piece", line: 2, column: 3 }]);
    }
  });

  it("should be told of as well where it says all there is to say and has none of its parts, as when it is typed by hand", () => {
    expect(parseSheet(`@group buy {\n  ${LINES.join("\n  ")}\n}\n`).problems).toMatchObject([{ code: "partless-piece", line: 2, column: 3 }]);
  });

  it("should be left alone where it has TextDraws", () => {
    for (const lines of [LINES.slice(0, 1), LINES]) {
      expect(parseSheet(`@group buy {\n  ${lines.join("\n  ")}\n  a { text: "x"; }\n}\n`).problems).toEqual([]);
    }
  });
});
