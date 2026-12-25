import type { IFontData } from "@satd/fonts";
import type { TColor, TTextDrawInit } from "@satd/model";

import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { IFontState } from "../../src/types/font-state.type.ts";
import type { ILine } from "../../src/types/line.type.ts";
import type { IPrint } from "../../src/types/print.type.ts";
import type { IRectangle } from "../../src/types/rectangle.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet, getGlyphQuad, toTexels } from "@satd/fonts";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { OUTLINE_DIRECTIONS, SHADOW_DIRECTIONS } from "../../src/consts/print.const.ts";
import { EButton } from "../../src/enums/button.enum.ts";
import { EPrintKind } from "../../src/enums/print-kind.enum.ts";
import { toFontState } from "../../src/helpers/font-state.helper.ts";
import { getCopyDirections, printLine, toFontBuffer, toOrigins } from "../../src/helpers/print.helper.ts";



/**
 * @description
 * A screen the size of the canvas. With a letter size of 1 by 1 a glyph is 32 pixels by 10, or by 8 for a short one,
 * and a unit is one pixel each way, so every number of a print can be worked out by hand.
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The screen most of the worked examples of the reference are on
 */
const FULL_HD: IScreen = { width: 1920, height: 1080 };

/**
 * @description
 * The color a line has unless a test gives it another
 */
const GRAY: TColor = 0xE1E1E1FF;

/**
 * @description
 * The background color a TextDraw has unless a test gives it another
 */
const BLACK: TColor = 0x000000FF;

/**
 * @description
 * Font data with made-up widths, which are nothing like the game's.
 * In the second table, which font 1 reads: a space is 6, and A, B and C are 19, 24 and 10.
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
  ],
};

/**
 * @description
 * Set the font state for a TextDraw with a letter size of 1 by 1 and no shadow, unless told otherwise
 *
 * @param init - Whatever differs from that
 * @param screen - The screen the text is printed on
 * @returns The state of the font code
 */
function stateOf(init: Partial<TTextDrawInit> = {}, screen: IScreen = CANVAS): IFontState {
  const state = toFontState(createTextDraw({ id: "a", name: "a", letterSize: { x: 1, y: 1 }, shadow: 0, ...init }), DATA, screen);

  invariant(isDefined(state), "the font draws text");

  return state;
}

/**
 * @description
 * Set the font state for a sprite that holds no texture slot, which the client prints the text of,
 * with a letter size of 1 by 1 and no shadow unless told otherwise
 *
 * @param init - Whatever differs from that
 * @returns The state of the font code
 */
function slotlessOf(init: Partial<TTextDrawInit> = {}): IFontState {
  const state = toFontState(createTextDraw({ id: "a", name: "a", letterSize: { x: 1, y: 1 }, shadow: 0, font: EFont.SPRITE, ...init }), DATA, CANVAS, {}, false);

  invariant(isDefined(state), "the client prints the text");

  return state;
}

/**
 * @description
 * Make a line of a text, at (100, 50), in gray and with nothing in the font buffer before it unless told otherwise
 *
 * @param text - The text of the line, of the ASCII range
 * @param x - Where its pen starts
 * @param y - Where its top is
 * @param color - The color it starts in
 * @param buffer - The font buffer, as the line finds it
 * @returns The line
 */
function lineOf(text: string, x: number = 100, y: number = 50, color: TColor = GRAY, buffer: IFontBuffer = EMPTY_FONT_BUFFER): ILine {
  const bytes = Array.from(text, character => character.charCodeAt(0));

  return { bytes, x, y, width: 0, color, size: bytes.length, buffer };
}

/**
 * @description
 * Make a font buffer that holds lines of the sheet fonts 1 and 3 are drawn from
 *
 * @param used - How many of its bytes are in use
 * @param init - Whatever else differs from a buffer that never ended on a copy
 * @returns The font buffer
 */
function bufferOf(used: number, init: Partial<IFontBuffer> = {}): IFontBuffer {
  return { used, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false, ...init };
}

/**
 * @description
 * Make a rectangle from its four edges
 *
 * @param left - Where its left edge is
 * @param top - Where its top edge is
 * @param right - Where its right edge is
 * @param bottom - Where its bottom edge is
 * @returns The rectangle
 */
function rect(left: number, top: number, right: number, bottom: number): IRectangle {
  return { left, top, right, bottom };
}

/**
 * @description
 * List the cells a print draws its glyphs from, each with the left edge of its rectangle
 *
 * @param print - The print
 * @returns A pair of cell and left edge for each glyph
 */
function cellsOf(print: IPrint): Array<[cell: number, left: number]> {
  return print.glyphs.map(glyph => [glyph.cell, glyph.rectangle.left]);
}

/**
 * @description
 * Take the one print of a line that has neither a shadow nor an outline
 *
 * @param prints - The prints of the line
 * @returns The line itself
 */
function only(prints: Array<IPrint>): IPrint {
  const [print, ...others] = prints;

  invariant(isDefined(print) && others.length === 0, "the line has one print");

  return print;
}

describe("printLine", () => {
  describe("the line itself", () => {
    it("should draw each glyph in a rectangle at the pen, and move the pen by the glyph's advance", () => {
      expect(printLine(stateOf(), lineOf("AB"), 0)).toEqual([
        {
          kind: EPrintKind.LINE,
          line: 0,
          x: 100,
          y: 50,
          glyphs: [
            { rectangle: rect(100, 50, 132, 60), cell: 33, texture: getGlyphQuad(33), color: GRAY },
            { rectangle: rect(119, 50, 151, 60), cell: 34, texture: getGlyphQuad(34), color: GRAY },
          ],
          buttons: [],
          emptiesBuffer: false,
        },
      ]);
    });

    it("should say which line it prints", () => {
      expect(only(printLine(stateOf(), lineOf("A"), 4)).line).toBe(4);
    });

    it("should draw nothing for a space and for an underscore, and move the pen for both", () => {
      expect(cellsOf(only(printLine(stateOf(), lineOf("A B_C"), 0)))).toEqual([[33, 100], [34, 125], [35, 155]]);
      expect(only(printLine(stateOf(), lineOf(" _ "), 0)).glyphs).toEqual([]);
    });

    it("should draw the glyph of the reference's example", () => {
      const state = stateOf({ letterSize: { x: 0.48, y: 1.12 } }, FULL_HD);
      const [glyph] = only(printLine(state, lineOf("A", 0, 0), 0)).glyphs;

      invariant(isDefined(glyph), "the letter is drawn");

      const texels = toTexels(glyph.texture);

      expect(glyph.cell).toBe(33);
      expect(glyph.rectangle).toEqual(rect(0, 0, 46.07999801635742, 27));
      expect(glyph.rectangle.right).toBeCloseTo(46.08, 4);
      expect(texels.left).toBe(32);
      expect(texels.right).toBeCloseTo(63.488, 3);
      expect(texels.top).toBeCloseTo(81.0752, 3);
      expect(texels.bottomLeft).toBeCloseTo(118.9248, 3);
      expect(texels.bottomRight).toBeCloseTo(118.9248, 3);
    });

    it("should keep the rectangle 32 times the scale wide with proportional off, and put it at the pen", () => {
      expect(only(printLine(stateOf({ proportional: false }), lineOf("AB"), 0)).glyphs.map(glyph => glyph.rectangle)).toEqual([
        rect(100, 50, 132, 60),
        rect(121, 50, 153, 60),
      ]);
    });

    it("should draw a glyph of the short last row in a lower rectangle", () => {
      const glyphs = only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("A.B"), 0)).glyphs;

      expect(glyphs.map(glyph => [glyph.cell, glyph.rectangle])).toEqual([
        [155, rect(100, 50, 132, 60)],
        [207, rect(121, 50, 153, 58)],
        [156, rect(136, 50, 168, 60)],
      ]);
      expect(glyphs[1]?.texture).toEqual(getGlyphQuad(207));
    });

    it("should draw the exclamation mark of font 3 from cell 0, in a tall rectangle, and move the pen by the width kept for it", () => {
      expect(only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("A.!B"), 0)).glyphs.map(glyph => [glyph.cell, glyph.rectangle])).toEqual([
        [155, rect(100, 50, 132, 60)],
        [207, rect(121, 50, 153, 58)],
        [0, rect(136, 50, 168, 60)],
        [156, rect(150, 50, 182, 60)],
      ]);
    });

    it("should draw the same signs of font 2 from their own cells", () => {
      expect(cellsOf(only(printLine(stateOf({ font: EFont.MENU }), lineOf("A.!B"), 0)))).toEqual([[155, 100], [14, 108], [1, 118], [156, 129]]);
    });

    it("should draw a capital and its small letter from the same cell in fonts 2 and 3, and from two cells in fonts 0 and 1", () => {
      expect(cellsOf(only(printLine(stateOf({ font: EFont.MENU }), lineOf("Aa"), 0))).map(([cell]) => cell)).toEqual([155, 155]);
      expect(cellsOf(only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("Aa"), 0))).map(([cell]) => cell)).toEqual([155, 155]);
      expect(cellsOf(only(printLine(stateOf({ font: EFont.GOTHIC }), lineOf("Aa"), 0))).map(([cell]) => cell)).toEqual([33, 65]);
      expect(cellsOf(only(printLine(stateOf({ font: EFont.SUBTITLES }), lineOf("Aa"), 0))).map(([cell]) => cell)).toEqual([33, 65]);
    });
  });

  describe("with tokens", () => {
    it("should recolor the glyphs after a color token and keep the alpha of the line", () => {
      const print = only(printLine(stateOf(), lineOf("A~r~B~h~C", 100, 50, 0x0102034D), 0));

      expect(print.glyphs.map(glyph => [glyph.rectangle.left, glyph.color])).toEqual([[100, 0x0102034D], [119, 0xB4191D4D], [143, 0xFF252B4D]]);
    });

    it("should start in the color the line is given", () => {
      expect(only(printLine(stateOf({ color: 0x11111111 }), lineOf("A", 100, 50, 0x22222222), 0)).glyphs[0]?.color).toBe(0x22222222);
    });

    it("should print nothing for a token, which has no width", () => {
      expect(cellsOf(only(printLine(stateOf(), lineOf("~r~A~z~~~B"), 0)))).toEqual([[33, 100], [34, 119]]);
    });

    it("should print nothing more after a token that ends the line, in fonts 0 and 1", () => {
      expect(cellsOf(only(printLine(stateOf({ font: EFont.SUBTITLES }), lineOf("A~r~"), 0)))).toEqual([[33, 100]]);
      expect(cellsOf(only(printLine(stateOf({ font: EFont.GOTHIC }), lineOf("A~r~"), 0)))).toEqual([[33, 100]]);
    });

    it("should print one glyph too many after a token that ends the line, in fonts 2 and 3", () => {
      const [letter, extra] = only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("A~r~"), 0)).glyphs;

      expect(letter).toMatchObject({ cell: 155, color: GRAY });
      expect(extra).toEqual({ rectangle: rect(121, 50, 153, 58), cell: 224, texture: getGlyphQuad(224), color: 0xB4191DFF });
      expect(cellsOf(only(printLine(stateOf({ font: EFont.MENU }), lineOf("A~r~"), 0)))).toEqual([[155, 100], [224, 108]]);
    });

    it("should draw the glyph too many from below the sheet", () => {
      const [extra] = only(printLine(stateOf({ font: EFont.MENU }), lineOf("~w~"), 0)).glyphs;

      expect(extra?.texture.top).toBeGreaterThan(1);
      expect(extra?.texture.left).toBe(0);
    });

    it("should print the glyph too many for a line that holds nothing and is not the first of the buffer, in fonts 2 and 3 only", () => {
      const after = (sheet: IFontBuffer["sheet"]): ILine => lineOf("", 100, 50, GRAY, bufferOf(52, { sheet }));

      expect(only(printLine(stateOf({ font: EFont.SUBTITLES }), after(EFontSheet.FONT1), 0)).glyphs).toEqual([]);
      expect(only(printLine(stateOf({ font: EFont.GOTHIC }), after(EFontSheet.FONT2), 0)).glyphs).toEqual([]);
      expect(cellsOf(only(printLine(stateOf({ font: EFont.MENU }), after(EFontSheet.FONT2), 0)))).toEqual([[224, 100]]);
      expect(cellsOf(only(printLine(stateOf({ font: EFont.PRICEDOWN }), after(EFontSheet.FONT1), 0)))).toEqual([[224, 100]]);
    });

    it("should print nothing for a line that holds nothing and is the first of the buffer", () => {
      expect(only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf(""), 0)).glyphs).toEqual([]);
      expect(only(printLine(stateOf({ font: EFont.MENU }), lineOf(""), 0)).glyphs).toEqual([]);
    });

    it("should take a line that holds nothing for the first of the buffer when the buffer is emptied for it", () => {
      const full = only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("", 100, 50, GRAY, bufferOf(460)), 0));
      const other = only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("", 100, 50, GRAY, bufferOf(52, { sheet: EFontSheet.FONT2 })), 0));

      expect(full).toMatchObject({ glyphs: [], emptiesBuffer: true });
      expect(other).toMatchObject({ glyphs: [], emptiesBuffer: true });
    });

    it("should print the glyph too many in every print of an empty line but the first of the buffer", () => {
      const [shadow, line] = printLine(stateOf({ font: EFont.PRICEDOWN, shadow: 1 }), lineOf(""), 0);
      const outline = printLine(stateOf({ font: EFont.MENU, outline: 1 }), lineOf(""), 0);

      expect(shadow?.glyphs).toEqual([]);
      expect(line?.glyphs.map(glyph => [glyph.cell, glyph.rectangle.left, glyph.color])).toEqual([[224, 100, GRAY]]);
      expect(outline.map(print => print.glyphs.length)).toEqual([0, 1, 1, 1, 1, 1, 1, 1, 1]);
    });

    it("should not print it after a glyph that ends the line", () => {
      expect(cellsOf(only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("~r~A"), 0)))).toEqual([[155, 100]]);
    });
  });

  describe("with buttons", () => {
    it("should draw a button at the pen, in white, and move the pen past it", () => {
      expect(only(printLine(stateOf(), lineOf("A~u~B"), 0))).toMatchObject({
        glyphs: [{ cell: 33, rectangle: rect(100, 50, 132, 60) }, { cell: 34, rectangle: rect(127.5, 50, 159.5, 60) }],
        buttons: [{ rectangle: rect(119, 51, 127.5, 59.5), button: EButton.UP, color: 0xFFFFFFFF, glyphsBefore: 1 }],
      });
    });

    it("should size a button by the scale down alone", () => {
      const [button] = only(printLine(stateOf({ letterSize: { x: 3, y: 2 } }), lineOf("~x~"), 0)).buttons;

      expect(button).toEqual({ rectangle: rect(100, 52, 117, 69), button: EButton.CROSS, color: 0xFFFFFFFF, glyphsBefore: 0 });
    });

    it("should give a button the alpha of the text", () => {
      const [button] = only(printLine(stateOf(), lineOf("~r~A~x~B", 100, 50, 0x0A141E40), 0)).buttons;

      expect(button).toEqual({ rectangle: rect(119, 51, 127.5, 59.5), button: EButton.CROSS, color: 0xFFFFFF40, glyphsBefore: 1 });
    });

    it("should draw two buttons side by side", () => {
      const print = only(printLine(stateOf(), lineOf("~u~~d~A"), 0));

      expect(print.buttons.map(button => [button.button, button.rectangle.left])).toEqual([[EButton.UP, 100], [EButton.DOWN, 108.5]]);
      expect(cellsOf(print)).toEqual([[33, 117]]);
    });

    it("should print nothing more after a button that ends the line, in any font", () => {
      const print = only(printLine(stateOf({ font: EFont.PRICEDOWN }), lineOf("A~u~"), 0));

      expect(cellsOf(print)).toEqual([[155, 100]]);
      expect(print.buttons).toHaveLength(1);
    });

    it("should move the pen past a button by the outline as well, taken as pixels", () => {
      const prints = printLine(stateOf({ outline: 2, letterSize: { x: 1, y: 1 } }), lineOf("A~u~B"), 0);
      const line = prints.at(-1);

      expect(line?.buttons).toEqual([{ rectangle: rect(121, 51, 129.5, 59.5), button: EButton.UP, color: 0xFFFFFFFF, glyphsBefore: 1 }]);
      expect(line?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([100, 131.5]);
    });

    it("should tell how many glyphs the print draws before each button", () => {
      const print = only(printLine(stateOf(), lineOf("~u~AB~d~C~x~"), 0));

      expect(cellsOf(print).map(([cell]) => cell)).toEqual([33, 34, 35]);
      expect(print.buttons.map(button => [button.button, button.glyphsBefore])).toEqual([[EButton.UP, 0], [EButton.DOWN, 2], [EButton.CROSS, 3]]);
    });

    it("should not count a blank, nor a glyph it drops off the screen, among the glyphs before a button", () => {
      const blank = only(printLine(stateOf(), lineOf("_ ~u~A"), 0));
      const dropped = only(printLine(stateOf(), lineOf("AB~u~C", -1), 0));

      expect(blank.buttons.map(button => button.glyphsBefore)).toEqual([0]);
      expect(dropped.glyphs.map(glyph => glyph.rectangle.left)).toEqual([18, 50.5]);
      expect(dropped.buttons.map(button => button.glyphsBefore)).toEqual([1]);
    });

    it("should not draw a button in a copy, and move the pen of the copy the same", () => {
      const [shadow, line] = printLine(stateOf({ shadow: 1 }), lineOf("A~x~B"), 0);

      expect(shadow?.buttons).toEqual([]);
      expect(shadow?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([101, 128.5]);
      expect(line?.buttons).toHaveLength(1);
      expect(line?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([100, 127.5]);
    });
  });

  describe("with a shadow", () => {
    it("should print one copy first, to the right and down by the size of the shadow, in the background color", () => {
      expect(printLine(stateOf({ shadow: 2 }), lineOf("AB"), 0)).toMatchObject([
        { kind: EPrintKind.SHADOW, x: 102, y: 52, glyphs: [{ rectangle: rect(102, 52, 134, 62), color: BLACK }, { rectangle: rect(121, 52, 153, 62), color: BLACK }] },
        { kind: EPrintKind.LINE, x: 100, y: 50, glyphs: [{ rectangle: rect(100, 50, 132, 60), color: GRAY }, { rectangle: rect(119, 50, 151, 60), color: GRAY }] },
      ]);
    });

    it("should shift the copy by each size from 1 to 4, in units of the canvas", () => {
      for (const shadow of [1, 2, 3, 4]) {
        expect(printLine(stateOf({ shadow }), lineOf("A"), 0).map(print => [print.kind, print.x, print.y])).toEqual([
          [EPrintKind.SHADOW, 100 + shadow, 50 + shadow],
          [EPrintKind.LINE, 100, 50],
        ]);
      }
    });

    it("should scale the shift by each axis of the screen", () => {
      const copies = [1, 2, 3, 4].map((shadow) => {
        const [copy] = printLine(stateOf({ shadow }, FULL_HD), lineOf("A", 300, 241.0714111328125), 0);

        return [copy?.x, copy?.y];
      });

      expect(copies).toEqual([
        [303, 243.4821319580078],
        [306, 245.89283752441406],
        [309, 248.30355834960938],
        [312, 250.714263916015625],
      ]);
    });

    it("should shift the copy to the left and up for a size below zero", () => {
      expect(printLine(stateOf({ shadow: -2 }), lineOf("A"), 0)[0]).toMatchObject({ kind: EPrintKind.SHADOW, x: 98, y: 48 });
      expect(printLine(stateOf({ shadow: 254 }), lineOf("A"), 0)[0]).toMatchObject({ kind: EPrintKind.SHADOW, x: 98, y: 48 });
      expect(printLine(stateOf({ shadow: 254 }, FULL_HD), lineOf("A", 300, 241.0714111328125), 0)[0]).toMatchObject({ x: 294, y: 236.24998474121094 });
    });

    it("should print no copy for a shadow of 0", () => {
      expect(printLine(stateOf({ shadow: 0 }), lineOf("A"), 0).map(print => print.kind)).toEqual([EPrintKind.LINE]);
    });

    it("should not change an advance", () => {
      const [shadow, line] = printLine(stateOf({ shadow: 4 }), lineOf("AB"), 0);

      expect(shadow?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([104, 123]);
      expect(line?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([100, 119]);
    });

    it("should keep the copy in the background color whatever the tokens of the line, with the background's own alpha", () => {
      const [shadow, line] = printLine(stateOf({ shadow: 1, backgroundColor: 0x09080706 }), lineOf("A~r~B~h~C", 100, 50, 0x0102034D), 0);

      expect(shadow?.glyphs.map(glyph => glyph.color)).toEqual([0x09080706, 0x09080706, 0x09080706]);
      expect(line?.glyphs.map(glyph => glyph.color)).toEqual([0x0102034D, 0xB4191D4D, 0xFF252B4D]);
    });

    it("should print the glyph too many in the copy as well, in the background color", () => {
      const [shadow, line] = printLine(stateOf({ shadow: 1, font: EFont.PRICEDOWN }), lineOf("A~r~"), 0);

      expect(shadow?.glyphs.map(glyph => [glyph.cell, glyph.rectangle.left, glyph.color])).toEqual([[155, 101, BLACK], [224, 122, BLACK]]);
      expect(line?.glyphs.map(glyph => [glyph.cell, glyph.rectangle.left, glyph.color])).toEqual([[155, 100, GRAY], [224, 121, 0xB4191DFF]]);
    });
  });

  describe("with an outline", () => {
    it("should print eight copies around the line, in the order of the reference, then the line itself", () => {
      expect(printLine(stateOf({ outline: 2 }), lineOf("A"), 0).map(print => [print.kind, print.x, print.y])).toEqual([
        [EPrintKind.OUTLINE, 102, 48],
        [EPrintKind.OUTLINE, 98, 48],
        [EPrintKind.OUTLINE, 102, 52],
        [EPrintKind.OUTLINE, 98, 52],
        [EPrintKind.OUTLINE, 102, 50],
        [EPrintKind.OUTLINE, 98, 50],
        [EPrintKind.OUTLINE, 100, 52],
        [EPrintKind.OUTLINE, 100, 48],
        [EPrintKind.LINE, 100, 50],
      ]);
    });

    it("should shift the copies by each size from 1 to 4", () => {
      for (const outline of [1, 2, 3, 4]) {
        const prints = printLine(stateOf({ outline }), lineOf("A"), 0);

        expect(prints).toHaveLength(9);
        expect(prints[0]).toMatchObject({ x: 100 + outline, y: 50 - outline });
        expect(prints[3]).toMatchObject({ x: 100 - outline, y: 50 + outline });
        expect(prints[7]).toMatchObject({ x: 100, y: 50 - outline });
      }
    });

    it("should scale the shifts by each axis of the screen", () => {
      const prints = printLine(stateOf({ outline: 1 }, FULL_HD), lineOf("A", 300, 241.0714111328125), 0);

      expect(prints.map(print => [print.x, print.y])).toEqual([
        [303, 238.6606903076172],
        [297, 238.6606903076172],
        [303, 243.4821319580078],
        [297, 243.4821319580078],
        [303, 241.0714111328125],
        [297, 241.0714111328125],
        [300, 243.4821319580078],
        [300, 238.6606903076172],
        [300, 241.0714111328125],
      ]);
      expect(printLine(stateOf({ outline: 3 }, FULL_HD), lineOf("A", 300, 241.0714111328125), 0)[0]).toMatchObject({ x: 309, y: 233.839263916015625 });
      expect(printLine(stateOf({ outline: 4 }, FULL_HD), lineOf("A", 300, 241.0714111328125), 0)[2]).toMatchObject({ x: 312, y: 250.714263916015625 });
    });

    it("should put the copies of a negative outline in the same eight places, in another order", () => {
      const positive = printLine(stateOf({ outline: 1 }), lineOf("A"), 0).map(print => `${print.x},${print.y}`);
      const negative = printLine(stateOf({ outline: -1 }), lineOf("A"), 0).map(print => `${print.x},${print.y}`);

      expect(negative.slice(0, 4)).toEqual(["99,51", "101,51", "99,49", "101,49"]);
      expect([...negative].sort()).toEqual([...positive].sort());
    });

    it("should print the copies in the background color and the line in its own", () => {
      const prints = printLine(stateOf({ outline: 1, backgroundColor: 0x10203040 }), lineOf("A"), 0);

      expect(prints.slice(0, 8).map(print => print.glyphs[0]?.color)).toEqual(Array.from({ length: 8 }).fill(0x10203040));
      expect(prints[8]?.glyphs[0]?.color).toBe(GRAY);
    });

    it("should widen every advance by the outline, in the copies and in the line itself", () => {
      for (const outline of [1, 2, 3, 4]) {
        const prints = printLine(stateOf({ outline }), lineOf("AB"), 0);

        expect(prints.at(-1)?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([100, 119 + outline]);
        expect(prints[4]?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([100 + outline, 119 + 2 * outline]);
      }
    });

    it("should tighten every advance for a negative outline", () => {
      expect(printLine(stateOf({ outline: -1 }), lineOf("AB"), 0).at(-1)?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([100, 118]);
      expect(printLine(stateOf({ outline: 255 }), lineOf("AB"), 0).at(-1)?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([100, 118]);
    });

    it("should take the place of the shadow", () => {
      const kinds = printLine(stateOf({ outline: 1, shadow: 3 }), lineOf("A"), 0).map(print => print.kind);

      expect(kinds).toEqual([...Array.from({ length: 8 }).fill(EPrintKind.OUTLINE), EPrintKind.LINE]);
    });
  });

  describe("at the edges of the screen", () => {
    it("should draw a glyph whose pen is on the left edge, and drop one whose pen is left of it", () => {
      expect(cellsOf(only(printLine(stateOf(), lineOf("AB", 0, 50), 0)))).toEqual([[33, 0], [34, 19]]);
      expect(cellsOf(only(printLine(stateOf(), lineOf("AB", -0.0009765625, 50), 0)))).toEqual([[34, 18.9990234375]]);
      expect(cellsOf(only(printLine(stateOf(), lineOf("AB", -1, 50), 0)))).toEqual([[34, 18]]);
    });

    it("should draw a glyph whose pen is on the right edge, and drop one whose pen is right of it", () => {
      expect(cellsOf(only(printLine(stateOf(), lineOf("AB", 621, 50), 0)))).toEqual([[33, 621], [34, 640]]);
      expect(cellsOf(only(printLine(stateOf(), lineOf("AB", 621.5, 50), 0)))).toEqual([[33, 621.5]]);
      expect(cellsOf(only(printLine(stateOf(), lineOf("AB", 641, 50), 0)))).toEqual([]);
    });

    it("should draw a line whose top is on the top edge, and drop one whose top is above it", () => {
      expect(only(printLine(stateOf(), lineOf("AB", 100, 0), 0)).glyphs).toHaveLength(2);
      expect(only(printLine(stateOf(), lineOf("AB", 100, -0.000030517578125), 0)).glyphs).toHaveLength(0);
      expect(only(printLine(stateOf(), lineOf("AB", 100, -5), 0)).glyphs).toHaveLength(0);
    });

    it("should draw a line whose top is on the bottom edge, and drop one whose top is below it", () => {
      expect(only(printLine(stateOf(), lineOf("AB", 100, 448), 0)).glyphs).toHaveLength(2);
      expect(only(printLine(stateOf(), lineOf("AB", 100, 448.5), 0)).glyphs).toHaveLength(0);
    });

    it("should draw a glyph whole when only its pen is on the screen", () => {
      expect(only(printLine(stateOf(), lineOf("A", 640, 448), 0)).glyphs[0]?.rectangle).toEqual(rect(640, 448, 672, 458));
    });

    it("should move the pen for a glyph it drops, so the glyphs after it stay where they were", () => {
      expect(cellsOf(only(printLine(stateOf(), lineOf("ABC", -30, 50), 0)))).toEqual([[35, 13]]);
    });

    it("should test each copy on its own, which can keep a shadow whose letters are dropped", () => {
      const [besideShadow, besideLine] = printLine(stateOf({ shadow: 2 }), lineOf("AB", -1, 50), 0);
      const [aboveShadow, aboveLine] = printLine(stateOf({ shadow: 2 }), lineOf("AB", 100, -1), 0);

      expect(besideShadow?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([1, 20]);
      expect(besideLine?.glyphs.map(glyph => glyph.rectangle.left)).toEqual([18]);
      expect(aboveShadow?.glyphs).toHaveLength(2);
      expect(aboveLine?.glyphs).toHaveLength(0);
    });

    it("should drop the copies of an outline that fall off the screen and keep the others", () => {
      const prints = printLine(stateOf({ outline: 1 }), lineOf("A", 0, 0), 0);

      expect(prints.map(print => print.glyphs.length)).toEqual([0, 0, 1, 0, 1, 0, 1, 0, 1]);
    });

    it("should drop a button whose pen is off the screen, and move the pen for it", () => {
      const print = only(printLine(stateOf(), lineOf("~u~A", -1, 50), 0));

      expect(print.buttons).toEqual([]);
      expect(cellsOf(print)).toEqual([[33, 7.5]]);
    });
  });

  describe("in the font of a sprite or of a model preview without a texture slot", () => {
    it("should place no glyph, whatever the bytes of the line", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW] as const) {
        expect(only(printLine(slotlessOf({ font }), lineOf("hud:radardisc Ab_~r~"), 3))).toEqual({ kind: EPrintKind.LINE, line: 3, x: 100, y: 50, glyphs: [], buttons: [], emptiesBuffer: false });
      }
    });

    it("should place a button at the pen, which glyphs with no width leave where it was", () => {
      const print = only(printLine(slotlessOf(), lineOf("AB~u~CD~d~"), 0));

      expect(print.glyphs).toEqual([]);
      expect(print.buttons).toEqual([
        { rectangle: rect(100, 51, 108.5, 59.5), button: EButton.UP, color: 0xFFFFFFFF, glyphsBefore: 0 },
        { rectangle: rect(108.5, 51, 117, 59.5), button: EButton.DOWN, color: 0xFFFFFFFF, glyphsBefore: 0 },
      ]);
    });

    it("should move the pen by the outline alone for every byte, and past a button by the outline as well", () => {
      const line = printLine(slotlessOf({ outline: 2 }), lineOf("AB~u~C~d~"), 0).at(-1);

      // Two bytes of 2 pixels each, then a button of 8.5 pixels and the outline, then one byte more.
      expect(line?.buttons.map(button => button.rectangle.left)).toEqual([104, 116.5]);
    });

    it("should drop a button whose pen is off the screen, as in any font", () => {
      expect(only(printLine(slotlessOf(), lineOf("~u~", -1), 0)).buttons).toEqual([]);
      expect(only(printLine(slotlessOf(), lineOf("~u~", 0), 0)).buttons).toHaveLength(1);
    });

    it("should print the copy of a shadow and the eight copies of an outline before the line, with no button in them", () => {
      const shadowed = printLine(slotlessOf({ shadow: 2 }), lineOf("~u~"), 0);
      const outlined = printLine(slotlessOf({ outline: 1 }), lineOf("~u~"), 0);

      expect(shadowed.map(print => [print.kind, print.x, print.y, print.buttons.length])).toEqual([[EPrintKind.SHADOW, 102, 52, 0], [EPrintKind.LINE, 100, 50, 1]]);
      expect(outlined.map(print => print.kind)).toEqual([...Array.from({ length: 8 }).fill(EPrintKind.OUTLINE), EPrintKind.LINE]);
      expect(outlined.map(print => print.buttons.length)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1]);
    });

    it("should empty the buffer for its first print when the buffer holds text of a sheet, or the text of the other of the two fonts", () => {
      const after = (sheet: IFontBuffer["sheet"]): ILine => lineOf("hud:radardisc", 100, 50, GRAY, bufferOf(72, { sheet }));

      expect(printLine(slotlessOf({ shadow: 2 }), after(EFontSheet.FONT1), 0).map(print => print.emptiesBuffer)).toEqual([true, false]);
      expect(printLine(slotlessOf({ shadow: 2 }), after(EFontSheet.FONT2), 0).map(print => print.emptiesBuffer)).toEqual([true, false]);
      expect(printLine(slotlessOf({ shadow: 2 }), after(EFont.PREVIEW), 0).map(print => print.emptiesBuffer)).toEqual([true, false]);
      expect(printLine(slotlessOf({ shadow: 2 }), after(EFont.SPRITE), 0).map(print => print.emptiesBuffer)).toEqual([false, false]);
      expect(printLine(slotlessOf({ shadow: 2, font: EFont.PREVIEW }), after(EFont.SPRITE), 0).map(print => print.emptiesBuffer)).toEqual([true, false]);
    });

    it("should empty the buffer between its own prints once the buffer is full, as for any text", () => {
      // A print of 13 bytes takes 64 bytes, and the buffer is emptied once 447 of them are in use: before the eighth print.
      expect(printLine(slotlessOf({ outline: 1 }), lineOf("hud:radardisc"), 0).map(print => print.emptiesBuffer)).toEqual([false, false, false, false, false, false, false, true, false]);
    });

    it("should empty the buffer for the first print of a text of a sheet that comes after it", () => {
      const line = lineOf("A", 100, 50, GRAY, bufferOf(64, { sheet: EFont.SPRITE }));

      expect(printLine(stateOf({ shadow: 2 }), line, 0).map(print => print.emptiesBuffer)).toEqual([true, false]);
      expect(printLine(stateOf({ shadow: 2, font: EFont.GOTHIC }), line, 0).map(print => print.emptiesBuffer)).toEqual([true, false]);
    });
  });

  describe("in the font buffer", () => {
    it("should empty the buffer for no print of a line that fits with its copies", () => {
      expect(printLine(stateOf({ shadow: 2 }), lineOf("A".repeat(20)), 0).map(print => print.emptiesBuffer)).toEqual([false, false]);
      expect(printLine(stateOf({ outline: 1 }), lineOf("A".repeat(7)), 0).map(print => print.emptiesBuffer)).toEqual(Array.from({ length: 9 }).fill(false));
    });

    it("should empty the buffer between the prints of an outlined line of 8 bytes or more", () => {
      const short = printLine(stateOf({ outline: 1 }), lineOf("A".repeat(8)), 0).map(print => print.emptiesBuffer);
      const long = printLine(stateOf({ outline: 1 }), lineOf("A".repeat(20)), 0).map(print => print.emptiesBuffer);

      expect(short).toEqual([false, false, false, false, false, false, false, false, true]);
      expect(long).toEqual([false, false, false, false, false, false, false, true, false]);
    });

    it("should empty the buffer for the first print of a line when it holds text of the other sheet", () => {
      const line = lineOf("A", 100, 50, GRAY, bufferOf(72, { sheet: EFontSheet.FONT2 }));

      expect(printLine(stateOf({ shadow: 2 }), line, 0).map(print => print.emptiesBuffer)).toEqual([true, false]);
      expect(printLine(stateOf({ shadow: 2, font: EFont.GOTHIC }), line, 0).map(print => print.emptiesBuffer)).toEqual([false, false]);
    });

    it("should empty the buffer by the bytes the game takes the line to have, not by those it writes", () => {
      const line = lineOf("A~up~", 100, 50, GRAY, bufferOf(456));

      expect(only(printLine(stateOf(), { ...line, size: 5 }, 0)).emptiesBuffer).toBe(true);
      expect(only(printLine(stateOf(), { ...line, size: 2 }, 0)).emptiesBuffer).toBe(false);
    });
  });
});

describe("toFontBuffer", () => {
  it("should add the line to what the buffer holds when the line has no copy", () => {
    expect(toFontBuffer(stateOf(), lineOf("A".repeat(20)))).toEqual(bufferOf(72));
    expect(toFontBuffer(stateOf(), lineOf("A".repeat(20), 100, 50, GRAY, bufferOf(144)))).toEqual(bufferOf(216));
  });

  it("should add the copy of a shadow and the eight copies of an outline before the line", () => {
    expect(toFontBuffer(stateOf({ shadow: 2 }), lineOf("A".repeat(20)))).toEqual(bufferOf(144));
    expect(toFontBuffer(stateOf({ outline: 1 }), lineOf("A".repeat(7)))).toEqual(bufferOf(504));
  });

  it("should end on the line itself, whatever copies it has", () => {
    expect(toFontBuffer(stateOf({ outline: 1 }), lineOf("A")).endsOnCopy).toBe(false);
    expect(toFontBuffer(stateOf({ shadow: 1 }), lineOf("A", 100, 50, GRAY, bufferOf(52, { endsOnCopy: true }))).endsOnCopy).toBe(false);
  });

  it("should tell that the buffer was emptied on a copy, for an outlined line of 8 bytes or more", () => {
    expect(toFontBuffer(stateOf({ outline: 1 }), lineOf("A".repeat(8)))).toEqual(bufferOf(60, { emptiedOnCopy: true }));
    expect(toFontBuffer(stateOf({ outline: 1 }), lineOf("A".repeat(20)))).toEqual(bufferOf(144, { emptiedOnCopy: true }));
  });

  it("should tell that the buffer was emptied on a line, when the first print of the line emptied it", () => {
    const line = lineOf("A", 100, 50, GRAY, bufferOf(460, { emptiedOnCopy: true }));

    expect(toFontBuffer(stateOf({ shadow: 1 }), line)).toEqual(bufferOf(104));
  });

  it("should take the sheet of the font", () => {
    expect(toFontBuffer(stateOf({ font: EFont.MENU }), lineOf("A")).sheet).toBe(EFontSheet.FONT2);
    expect(toFontBuffer(stateOf({ font: EFont.PRICEDOWN }), lineOf("A")).sheet).toBe(EFontSheet.FONT1);
  });

  it("should take the font of a sprite or of a model preview without a slot for the sheet of its text", () => {
    expect(toFontBuffer(slotlessOf(), lineOf("hud:radardisc"))).toEqual(bufferOf(64, { sheet: EFont.SPRITE }));
    expect(toFontBuffer(slotlessOf({ font: EFont.PREVIEW, shadow: 2 }), lineOf("_", 100, 50, GRAY, bufferOf(72)))).toEqual(bufferOf(104, { sheet: EFont.PREVIEW }));
  });

  it("should count every byte the game writes, also past the place it cut the line at", () => {
    const line = lineOf("A~up~");

    expect(toFontBuffer(stateOf(), { ...line, size: 2 }).used).toBe(56);
  });
});

describe("getCopyDirections", () => {
  it("should be one direction for a shadow, eight for an outline, and none for a text with neither", () => {
    expect(getCopyDirections(stateOf({ shadow: 2 }))).toBe(SHADOW_DIRECTIONS);
    expect(getCopyDirections(stateOf({ outline: 1 }))).toBe(OUTLINE_DIRECTIONS);
    expect(getCopyDirections(stateOf({ outline: 1, shadow: 2 }))).toBe(OUTLINE_DIRECTIONS);
    expect(getCopyDirections(stateOf())).toEqual([]);
  });
});

describe("toOrigins", () => {
  it("should put the pen of the copy where the shadow is, then that of the line where the line is", () => {
    expect(toOrigins(stateOf({ shadow: 2 }), lineOf("AB"))).toEqual([[EPrintKind.SHADOW, 102, 52], [EPrintKind.LINE, 100, 50]]);
  });

  it("should tell of the line alone when it has no copy", () => {
    expect(toOrigins(stateOf(), lineOf("AB"))).toEqual([[EPrintKind.LINE, 100, 50]]);
  });

  it("should tell of the prints printLine gives", () => {
    for (const init of [{ outline: 3 }, { shadow: 254 }, {}]) {
      const state = stateOf(init, FULL_HD);

      expect(toOrigins(state, lineOf("AB"))).toEqual(printLine(state, lineOf("AB"), 0).map(print => [print.kind, print.x, print.y]));
    }
  });
});
