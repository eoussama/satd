import type { ISheetTyping } from "../types/sheet.type.ts";

import { EPieceKind, PIECE_SETTINGS } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { nest } from "../../test/groups.ts";
import { follow, keepPalettes, regild, SHOP } from "../../test/palettes.ts";
import { putPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { changePalette } from "../palette/change.helper.ts";
import { watchPalettes } from "../palette/watch.helper.ts";
import { followPieces } from "../piece/color.helper.ts";
import { changePieces } from "../piece/value.helper.ts";
import { findChange } from "./diff.helper.ts";
import { pickFromSheet, settleSheet, typeSheet, watchSheet } from "./sync.helper.ts";



let stops: ReadonlyArray<() => void> = [];

const COLOR = { action: "Change color", setting: PIECE_SETTINGS.button[2]! };
const LETTERS = { action: "Change text color", setting: PIECE_SETTINGS.button[1]! };

/**
 * @description
 * Read the text, once it says the document
 *
 * @returns The text
 */
function text(): string {
  settleSheet(false);

  return useSheetStore.getState().draft?.source ?? useSheetStore.getState().said?.reading.source ?? "";
}

/**
 * @description
 * Read the line the text says the settings in
 *
 * @returns What stands behind its name
 */
function settings(): string | undefined {
  return /piece-settings: ([^\n]*)/.exec(text())?.[1];
}

/**
 * @description
 * Type something in the text in place of something it has, and go to the first line after that
 *
 * @param before - What is replaced
 * @param after - What stands there then
 */
function type(before: string, after: string): void {
  const source = text().replace(before, () => after);
  const change = findChange(text(), source)!;
  const caret = change.start + change.text.length;
  const how: ISheetTyping = { key: null, joins: true, from: caret, to: caret };

  typeSheet(source, change, how);
  vi.advanceTimersByTime(SHEET_PAUSE);
  pickFromSheet(0, 0);
  vi.advanceTimersByTime(SHEET_PAUSE);
}

/**
 * @description
 * Read what the colors of the button are, and what they follow, as its group says and as two of its parts have it
 *
 * @returns The colors, each with what it follows
 */
function colors(): unknown {
  const { named, values } = readSaid();
  const [fill, label] = [readTextDraw("button_fill"), readTextDraw("button_label")];

  expect([fill.color, label.color]).toEqual([values.color, values["text-color"]]);
  expect([fill.named?.color, label.named?.color]).toEqual([named?.color, named?.["text-color"]]);

  return [[values.color, named?.color ?? null], [values["text-color"], named?.["text-color"] ?? null]];
}

const GOLD = [0xF2C14EFF, follow("gold")];
const HALF = [0xF2C14E80, follow("gold", 0x80)];

describe("what is ready-made in the text whose colors follow a palette", () => {
  beforeEach(async () => {
    await PALETTES_PART.load();
    vi.useFakeTimers();
    keepPalettes(SHOP);
    useDocumentStore.getState().open(putPiece(nest("a"), EPieceKind.BUTTON));
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    stops = [watchPalettes(), watchSheet()];
    // Comments of the user's tell whether anything but what changed was written.
    type("a {", "// Mine\na {");
    type("\"corner\" 6;", "\"corner\" (2 * 3); // round");
    useDocumentStore.getState().select([], ["button"]);
    followPieces(COLOR, follow("gold"));
    followPieces(LETTERS, follow("gold", 0x80));
  });

  afterEach(() => {
    expect(text()).toContain("// Mine\n");
    expect(useSheetStore.getState().said?.reading.faults).toEqual([]);
    stops.forEach(stop => stop());
    vi.useRealTimers();
  });

  it("should have them say its names, with an alpha of their own, and go back with an undo", () => {
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold 128 \"color\" $gold \"corner\" (2 * 3); // round");
    expect(text()).toContain("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n");
    expect(text()).toContain("    part: \"button_fill\";\n");
    expect(text().match(/ {4}color: \$gold;/g)).toHaveLength(6);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" #FFFFFFFF \"color\" #2F7DEBFF \"corner\" (2 * 3); // round");
    expect(text()).not.toContain("$gold");
    useDocumentStore.getState().redo();
    useDocumentStore.getState().redo();
    expect([settings(), colors()]).toEqual(["\"text\" \"Button\" \"text-color\" $gold 128 \"color\" $gold \"corner\" (2 * 3); // round", [GOLD, HALF]]);
  });

  it("should be let go of, or given an alpha, in that one place of the line", () => {
    changePieces(COLOR, () => 0x112233FF);
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold 128 \"color\" #112233FF \"corner\" (2 * 3); // round");
    changePieces(LETTERS, () => 0xF2C14EFF);
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold \"color\" #112233FF \"corner\" (2 * 3); // round");
  });

  it("should be written as the number it is once it is let go of with the color kept, or as another color that has that number", () => {
    followPieces(COLOR, null);
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold 128 \"color\" #F2C14EFF \"corner\" (2 * 3); // round");

    changePalette("shop", palette => ({ ...palette, colors: [...palette.colors, { id: "sun", name: "sun", color: 0xF2C14EFF }] }));
    followPieces(COLOR, follow("sun"));
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold 128 \"color\" $sun \"corner\" (2 * 3); // round");
    followPieces(COLOR, follow("gold"));
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold 128 \"color\" $gold \"corner\" (2 * 3); // round");
  });

  it("should follow what is typed there, and be free with a color that is", () => {
    type("\"color\" $gold", "\"color\" $ink 9");
    expect(colors()).toEqual([[0x10141F09, follow("ink", 9)], HALF]);
    expect(text().match(/ {4}color: \$ink 9;/g)).toHaveLength(6);

    type("\"text-color\" $gold 128", "\"text-color\" #ABC");
    expect(colors()).toEqual([[0x10141F09, follow("ink", 9)], [0xAABBCCFF, null]]);
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" #ABC \"color\" $ink 9 \"corner\" (2 * 3); // round");
  });

  it("should follow what is typed for all of its parts, as an AI chat does that leaves the line on top", () => {
    const source = text().replaceAll("    color: $gold;", "    color: $ink;");
    const change = findChange(text(), source)!;

    typeSheet(source, change, { key: null, joins: false, from: 0, to: 0 });
    vi.advanceTimersByTime(SHEET_PAUSE);

    expect(colors()).toEqual([[0x10141FFF, follow("ink")], HALF]);
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold 128 \"color\" $ink \"corner\" (2 * 3); // round");
    expect(text()).not.toContain("own:");
  });

  it("should stay what they are while a name is half typed", () => {
    type("\"color\" $gold", "\"color\" $gol");
    expect(colors()).toEqual([GOLD, HALF]);
    expect(useSheetStore.getState().said?.reading.faults).toHaveLength(1);
    type("\"color\" $gol", "\"color\" $gold");
    type("$gold 128", "$gold 12x");
    expect(colors()).toEqual([GOLD, HALF]);
    type("$gold 12x", "$gold 128");
  });

  it("should go along with a value that is typed in the palette, with nothing else of the text written", () => {
    const before = text();

    type("$gold: #F2C14EFF", "$gold: #112233");
    expect(colors()).toEqual([[0x112233FF, follow("gold")], [0x11223380, follow("gold", 0x80)]]);
    expect(text()).toBe(before.replace("#F2C14EFF", "#112233"));

    changePalette("shop", () => regild(0x445566FF));
    expect(text()).toBe(before.replace("#F2C14EFF", "#445566FF"));
    expect(colors()).toEqual([[0x445566FF, follow("gold")], [0x44556680, follow("gold", 0x80)]]);
  });

  it("should be called as the color is once its name is typed over, or changed anywhere else", () => {
    type("$gold: ", "$amber: ");
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $amber 128 \"color\" $amber \"corner\" (2 * 3); // round");
    expect(colors()).toEqual([GOLD, HALF]);

    changePalette("shop", palette => ({ ...palette, colors: palette.colors.map(color => color.id === "gold" ? { ...color, name: "sun" } : color) }));
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $sun 128 \"color\" $sun \"corner\" (2 * 3); // round");
    expect(colors()).toEqual([GOLD, HALF]);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    expect(settings()).toContain("\"text-color\" $gold 128 \"color\" $gold ");
  });

  it("should lose no color whose line is cut and pasted a line lower", () => {
    type("  $gold: #F2C14EFF;\n", "");
    expect(colors()).toEqual([[0xF2C14EFF, null], [0xF2C14E80, null]]);
    // Where it was used the text goes on saying the name, and says that nothing defines it.
    expect(settings()).toContain("\"color\" $gold ");

    type("  $ink: #10141FFF;\n", "  $ink: #10141FFF;\n  $gold: #F2C14EFF;\n");
    expect(colors()).toEqual([GOLD, HALF]);
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $gold 128 \"color\" $gold \"corner\" (2 * 3); // round");
  });

  it("should have the word of its palette in front once another one has the name too, and be the values once it is gone", () => {
    type("// Mine", "@palette Bank {\n  $gold: #111;\n}\n\n// Mine");
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" $Los_Santos.gold 128 \"color\" $Los_Santos.gold \"corner\" (2 * 3); // round");
    expect(colors()).toEqual([GOLD, HALF]);

    type("\"color\" $Los_Santos.gold", "\"color\" $Bank.gold");
    expect(readSaid().values.color).toBe(0x111111FF);

    changePalette("shop", () => null);
    expect(settings()).toBe("\"text\" \"Button\" \"text-color\" #F2C14E80 \"color\" $Bank.gold \"corner\" (2 * 3); // round");
    expect(readTextDraw("button_label").named).toBeUndefined();
  });

  it("should go along with a color that is dragged", () => {
    const { beginGesture, commitGesture, updateGesture } = useDocumentStore.getState();

    beginGesture("Change gold");
    updateGesture(document => ({ ...document, palettes: [regild(0x112233FF)] }));
    expect(text()).toContain("$gold: #112233FF;");
    updateGesture(document => ({ ...document, palettes: [regild(0x223344FF)] }));
    commitGesture();
    expect(colors()).toEqual([[0x223344FF, follow("gold")], [0x22334480, follow("gold", 0x80)]]);
    expect(settings()).toContain("\"text-color\" $gold 128 \"color\" $gold ");
  });

  it("should have the strips of a gradient written as they are made of the color that changed", () => {
    useDocumentStore.getState().change("Add", document => putPiece(document, EPieceKind.GRADIENT, { from: 0x000000FF, to: 0x000000FF, steps: 3 }), null, [], ["gradient"]);
    followPieces({ action: "Change to", setting: PIECE_SETTINGS.gradient[1]! }, follow("gold"));
    expect(text()).toContain("piece-settings: \"from\" #000000FF \"to\" $gold \"direction\" \"down\" \"steps\" 3;");
    expect(text()).toContain("  gradient_2 {\n    part: \"gradient_2\";\n");

    type("$gold: #F2C14EFF", "$gold: #808080");
    expect([readTextDraw("gradient_2").color, readTextDraw("gradient_3").color]).toEqual([0x404040FF, 0x808080FF]);
    expect(text()).toContain("color: #404040FF;");
    expect(text()).toContain("\"to\" $gold ");
  });
});
