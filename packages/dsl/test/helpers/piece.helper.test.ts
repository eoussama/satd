import type { IDocument, IPiece } from "@satd/model";

import { createDocument, createPieceValues, createTextDraw, EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { writeSheetCopies } from "../../src/helpers/copy.helper.ts";
import { printSheet } from "../../src/helpers/print.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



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

const LINES = ["piece: button 1;", "piece-place: 200 140 80 24;", "piece-screen: 1920 1080;"];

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
    expect(read(...LINES, "piece-settings: \"corner\" 999 \"color\" 5 \"text\" \"Buy\";")).toMatchObject([{ values: { color: 0x2F7DEBFF, corner: 6, text: "Buy" } }, ["\"corner\" takes a number from 0 to 224. 999 is none.", "\"color\" takes a color, written #RRGGBB or #RRGGBBAA. 5 is none."]]);
    expect(read(...LINES, "piece-settings: \"dots\" 9;")[1]).toEqual(["\"dots\" takes 8, 12, 16, 20, 24, 32, 40 or \"smooth\". 9 is none."]);
    expect(read(...LINES, "piece-settings: \"corner\";")).toEqual([toPiece(), ["piece-settings takes what each setting is set to after its name, and nothing follows the last."]]);
    expect(read(...LINES, "piece-settings: corner 3;")[1]).toEqual(["piece-settings takes the name of a setting between double quotes and what it is set to after it, and corner is a word."]);
    expect(parseSheet("a {\n  piece: button 1;\n}\n").problems.map(({ message }) => message)).toEqual(["Only a group is ready-made, and has piece."]);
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
});
