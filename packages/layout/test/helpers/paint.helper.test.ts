import type { TColor } from "@satd/model";

import type { TButton } from "../../src/enums/button.enum.ts";
import type { TCommand } from "../../src/types/command.type.ts";
import type { IHeldPrint } from "../../src/types/held-print.type.ts";
import type { IPlacedButton } from "../../src/types/placed-button.type.ts";
import type { IPlacedGlyph } from "../../src/types/placed-glyph.type.ts";
import type { TPrintSheet } from "../../src/types/print-sheet.type.ts";

import { EFontSheet, getGlyphQuad } from "@satd/fonts";
import { EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EButton } from "../../src/enums/button.enum.ts";
import { ECommandKind } from "../../src/enums/command-kind.enum.ts";
import { EPrintKind } from "../../src/enums/print-kind.enum.ts";
import { paintPrints } from "../../src/helpers/paint.helper.ts";



/**
 * @description
 * The color a glyph has unless a test gives it another
 */
const GRAY: TColor = 0xE1E1E1FF;

/**
 * @description
 * Make glyphs that can be told apart by their left edges, which count up from a number
 *
 * @param count - How many to make
 * @param from - The left edge of the first one
 * @param color - Their color
 * @returns The glyphs
 */
function glyphsOf(count: number, from: number = 0, color: TColor = GRAY): Array<IPlacedGlyph> {
  return Array.from({ length: count }, (_, index) => {
    return { rectangle: { left: from + index, top: 50, right: from + index + 32, bottom: 60 }, cell: 33, texture: getGlyphQuad(33), color };
  });
}

/**
 * @description
 * Make a button that stands after a number of the glyphs of its print
 *
 * @param glyphsBefore - How many glyphs its print draws before it
 * @param button - The button
 * @returns The button, as it is drawn
 */
function buttonOf(glyphsBefore: number, button: TButton = EButton.UP): IPlacedButton {
  return { rectangle: { left: 1000 + glyphsBefore, top: 51, right: 1008.5 + glyphsBefore, bottom: 59.5 }, button, color: 0xFFFFFFFF, glyphsBefore };
}

/**
 * @description
 * Make a print as the font buffer holds it
 *
 * @param textdrawId - The id of the TextDraw it is of
 * @param glyphs - The glyphs it draws
 * @param buttons - The buttons it draws
 * @param sheet - The sheet its glyphs are cut from, or its font when it is cut from none
 * @returns The print
 */
function hold(textdrawId: string, glyphs: Array<IPlacedGlyph>, buttons: Array<IPlacedButton> = [], sheet: TPrintSheet = EFontSheet.FONT1): IHeldPrint {
  return { textdrawId, sheet, print: { kind: EPrintKind.LINE, line: 0, x: 0, y: 50, glyphs, buttons, emptiesBuffer: false } };
}

/**
 * @description
 * Write commands down in short: the left edge of a glyph, and the letter b with the left edge of a button
 *
 * @param commands - The commands
 * @returns A mark for each command, in order
 */
function marksOf(commands: ReadonlyArray<TCommand>): Array<number | string> {
  return commands.map(command => command.kind === ECommandKind.BUTTON ? `b${command.rectangle.left}` : command.rectangle.left);
}

/**
 * @description
 * Count up from a number
 *
 * @param count - How many numbers to give
 * @param from - The first of them
 * @returns The numbers
 */
function range(count: number, from: number = 0): Array<number> {
  return Array.from({ length: count }, (_, index) => from + index);
}

describe("paintPrints", () => {
  it("should paint nothing for a buffer that holds no print", () => {
    expect(paintPrints([])).toEqual([]);
  });

  it("should paint nothing for prints that draw nothing", () => {
    expect(paintPrints([hold("a", []), hold("b", [])])).toEqual([]);
  });

  it("should paint a glyph as it was placed, from the sheet of its print and for the TextDraw of its print", () => {
    const [glyph] = glyphsOf(1, 100, 0x11223344);

    expect(paintPrints([hold("a", [glyph!], [], EFontSheet.FONT2)])).toEqual([
      { kind: ECommandKind.GLYPH, textdrawId: "a", rectangle: { left: 100, top: 50, right: 132, bottom: 60 }, sheet: EFontSheet.FONT2, texture: getGlyphQuad(33), color: 0x11223344 },
    ]);
  });

  it("should paint a button as it was placed, for the TextDraw of its print", () => {
    expect(paintPrints([hold("a", [], [buttonOf(0, EButton.CROSS)])])).toEqual([
      { kind: ECommandKind.BUTTON, textdrawId: "a", rectangle: { left: 1000, top: 51, right: 1008.5, bottom: 59.5 }, button: EButton.CROSS, color: 0xFFFFFFFF },
    ]);
  });

  it("should paint the buttons of a print that is cut from no sheet, and no glyph of it", () => {
    for (const font of [EFont.SPRITE, EFont.PREVIEW] as const) {
      const commands = paintPrints([hold("late", glyphsOf(2), [buttonOf(1), buttonOf(2, EButton.DOWN)], font), hold("a", glyphsOf(1, 10))]);

      expect(marksOf(commands)).toEqual(["b1001", "b1002", 10]);
      expect(commands.map(command => command.textdrawId)).toEqual(["late", "late", "a"]);
    }
  });

  it("should paint the glyphs in the order the prints were written, each print from left to right", () => {
    const commands = paintPrints([hold("a", glyphsOf(2, 10)), hold("b", glyphsOf(3, 20)), hold("a", glyphsOf(1, 30))]);

    expect(marksOf(commands)).toEqual([10, 11, 20, 21, 22, 30]);
    expect(commands.map(command => command.textdrawId)).toEqual(["a", "a", "b", "b", "b", "a"]);
  });

  it("should paint a button before the glyphs of its own print, those that stand before it included", () => {
    expect(marksOf(paintPrints([hold("a", glyphsOf(3), [buttonOf(2)])]))).toEqual(["b1002", 0, 1, 2]);
  });

  it("should paint a button before the glyphs of the prints written before its own, and of those written after", () => {
    const commands = paintPrints([hold("a", glyphsOf(2, 10)), hold("b", glyphsOf(2, 20), [buttonOf(1)]), hold("c", glyphsOf(2, 30))]);

    expect(marksOf(commands)).toEqual(["b1001", 10, 11, 20, 21, 30, 31]);
    expect(commands.map(command => command.textdrawId)).toEqual(["b", "a", "a", "b", "b", "c", "c"]);
  });

  it("should paint the buttons in the order the game reaches them", () => {
    const commands = paintPrints([
      hold("a", glyphsOf(2), [buttonOf(0, EButton.UP), buttonOf(1, EButton.DOWN), buttonOf(2, EButton.LEFT)]),
      hold("b", [], [buttonOf(0, EButton.RIGHT)]),
    ]);

    expect(commands.map(command => command.kind === ECommandKind.BUTTON ? command.button : null)).toEqual([
      EButton.UP,
      EButton.DOWN,
      EButton.LEFT,
      EButton.RIGHT,
      null,
      null,
    ]);
  });

  it("should paint the glyphs once it has gathered 384 of them, before a button it reaches after that", () => {
    const commands = paintPrints([hold("a", glyphsOf(390), [buttonOf(384)])]);

    expect(marksOf(commands)).toEqual([...range(384), "b1384", ...range(6, 384)]);
  });

  it("should keep the glyphs gathered until the 384th, and paint a button it reaches at the 383rd first", () => {
    const commands = paintPrints([hold("a", glyphsOf(390), [buttonOf(383)])]);

    expect(marksOf(commands)).toEqual(["b1383", ...range(390)]);
  });

  it("should count the glyphs it gathers across the prints", () => {
    const commands = paintPrints([hold("a", glyphsOf(200)), hold("a", glyphsOf(200, 500), [buttonOf(190)])]);

    expect(marksOf(commands)).toEqual([...range(200), ...range(184, 500), "b1190", ...range(16, 684)]);
  });

  it("should start gathering anew after each 384 glyphs", () => {
    const commands = paintPrints([hold("a", glyphsOf(800), [buttonOf(100), buttonOf(500), buttonOf(790)])]);

    expect(marksOf(commands)).toEqual(["b1100", ...range(384), "b1500", ...range(384, 384), "b1790", ...range(32, 768)]);
  });

  it("should paint every glyph once, whatever their number", () => {
    expect(marksOf(paintPrints([hold("a", glyphsOf(383))]))).toEqual(range(383));
    expect(marksOf(paintPrints([hold("a", glyphsOf(384))]))).toEqual(range(384));
    expect(marksOf(paintPrints([hold("a", glyphsOf(385))]))).toEqual(range(385));
    expect(marksOf(paintPrints([hold("a", glyphsOf(1000))]))).toEqual(range(1000));
  });

  it("should paint a print that is painted again by the very same commands, and by others for another TextDraw", () => {
    const held = hold("a", glyphsOf(3), [buttonOf(1)]);
    const first = paintPrints([held]);

    expect(paintPrints([hold("b", glyphsOf(1)), { ...held }]).slice(-3)).toEqual(first.slice(-3));
    expect(paintPrints([{ ...held }]).every((command, index) => command === first[index])).toBe(true);
    expect(paintPrints([{ ...held, textdrawId: "b" }]).map(command => command.textdrawId)).toEqual(["b", "b", "b", "b"]);
  });

  it("should leave the prints it is given as they are", () => {
    const print = Object.freeze(hold("a", glyphsOf(2), [buttonOf(1)]));

    Object.freeze(print.print.glyphs);
    Object.freeze(print.print.buttons);

    expect(marksOf(paintPrints(Object.freeze([print])))).toEqual(["b1001", 0, 1]);
  });
});
