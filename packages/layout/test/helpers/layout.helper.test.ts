import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TColor, TTextDrawInit } from "@satd/model";

import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { IPreviewLayout, ISpriteLayout, ITextLayout } from "../../src/types/layout.type.ts";
import type { IPrint } from "../../src/types/print.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { invariant } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { EButton } from "../../src/enums/button.enum.ts";
import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { EPrintKind } from "../../src/enums/print-kind.enum.ts";
import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";
import { layoutTextDraw } from "../../src/helpers/layout.helper.ts";



/**
 * @description
 * A screen the size of the canvas. With a letter size of 1 by 1 a unit is a pixel, the scale across is 1,
 * a glyph is 32 pixels by 10 and the pitch is 9, so every number of a layout can be worked out by hand.
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The screen most of the worked examples of the reference are on
 */
const FULL_HD: IScreen = { width: 1920, height: 1080 };

/**
 * @description
 * The color a TextDraw has unless a test gives it another
 */
const GRAY: TColor = 0xE1E1E1FF;

/**
 * @description
 * Font data with made-up widths, which are nothing like the game's.
 * In the second table, which font 1 reads: a space is 6, and A, B, C and D are 19, 24, 10 and 15.
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
  ],
};

/**
 * @description
 * The widths of the second table that the reference quotes in its examples, each under its slot:
 * those of a space and of the letters of Hello World
 */
const QUOTED_WIDTHS: ReadonlyMap<number, number> = new Map([[0, 15], [40, 22], [69, 19], [76, 9], [79, 21], [55, 31], [82, 15], [68, 20]]);

/**
 * @description
 * The made-up font data, with the quoted widths in place
 */
const QUOTED: IFontData = {
  tables: [
    DATA.tables[0],
    { ...DATA.tables[1], widths: DATA.tables[1].widths.map((width, slot) => QUOTED_WIDTHS.get(slot) ?? width) },
  ],
};

/**
 * @description
 * What the examples of the reference share: the default letter size, and no shadow unless they ask for one
 */
const EXAMPLE: Partial<TTextDrawInit> = { letterSize: { x: 0.48, y: 1.12 }, shadow: 0 };

/**
 * @description
 * Make a TextDraw at (100, 50) with a letter size of 1 by 1 and no shadow, unless told otherwise
 *
 * @param init - Whatever differs from that
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "a", position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, shadow: 0, ...init });
}

/**
 * @description
 * Lay out a TextDraw that draws text
 *
 * @param init - Whatever differs from a TextDraw at (100, 50) with a letter size of 1 by 1 and no shadow
 * @param data - The widths of the glyphs
 * @param screen - The screen to lay it out on
 * @param buffer - The font buffer, as the TextDraw finds it
 * @returns The layout of its text
 */
function layoutText(init: Partial<TTextDrawInit>, data: IFontData = DATA, screen: IScreen = CANVAS, buffer: IFontBuffer = EMPTY_FONT_BUFFER): ITextLayout {
  const layout = layoutTextDraw(make(init), data, screen, {}, buffer);

  invariant(layout?.kind === ELayoutKind.TEXT, "the TextDraw draws text");

  return layout;
}

/**
 * @description
 * Lay out a sprite
 *
 * @param init - Whatever differs from a TextDraw at (100, 50)
 * @param screen - The screen to lay it out on
 * @returns The layout of the sprite
 */
function layoutSprite(init: Partial<TTextDrawInit>, screen: IScreen = FULL_HD): ISpriteLayout {
  const layout = layoutTextDraw(make({ font: EFont.SPRITE, ...init }), DATA, screen);

  invariant(layout?.kind === ELayoutKind.SPRITE, "the TextDraw is a sprite");

  return layout;
}

/**
 * @description
 * Lay out a model preview
 *
 * @param init - Whatever differs from a TextDraw at (100, 50)
 * @param screen - The screen to lay it out on
 * @returns The layout of the model preview
 */
function layoutPreview(init: Partial<TTextDrawInit>, screen: IScreen = FULL_HD): IPreviewLayout {
  const layout = layoutTextDraw(make({ font: EFont.PREVIEW, ...init }), DATA, screen);

  invariant(layout?.kind === ELayoutKind.PREVIEW, "the TextDraw is a model preview");

  return layout;
}

/**
 * @description
 * Lay out a sprite that holds no texture slot, which the client draws as text
 *
 * @param init - Whatever differs from a sprite at (100, 50) with a letter size of 1 by 1 and no shadow
 * @param buffer - The font buffer, as the TextDraw finds it
 * @returns The layout of its text
 */
function layoutSlotless(init: Partial<TTextDrawInit>, buffer: IFontBuffer = EMPTY_FONT_BUFFER): ITextLayout {
  const layout = layoutTextDraw(make({ font: EFont.SPRITE, ...init }), DATA, CANVAS, {}, buffer, false);

  invariant(layout?.kind === ELayoutKind.TEXT, "the client draws the TextDraw as text");

  return layout;
}

/**
 * @description
 * Read the lines of a layout back as texts
 *
 * @param layout - The layout of a text
 * @returns The bytes of each line, as a text
 */
function textsOf(layout: ITextLayout): Array<string> {
  return layout.lines.map(line => String.fromCharCode(...line.bytes));
}

/**
 * @description
 * List the left edges of the glyphs a print draws
 *
 * @param print - The print
 * @returns The left edge of each glyph
 */
function leftsOf(print?: IPrint): Array<number> {
  return (print?.glyphs ?? []).map(glyph => glyph.rectangle.left);
}

describe("layoutTextDraw", () => {
  describe("for text", () => {
    it("should lay out the lines, their prints and the bounds of a text", () => {
      expect(layoutTextDraw(make({ text: "AB" }), DATA, CANVAS)).toEqual({
        kind: ELayoutKind.TEXT,
        sheet: EFontSheet.FONT1,
        lines: [{ bytes: [65, 66], x: 100, y: 50, width: 143, color: GRAY, size: 2, buffer: EMPTY_FONT_BUFFER }],
        prints: [
          {
            kind: EPrintKind.LINE,
            line: 0,
            x: 100,
            y: 50,
            glyphs: [
              expect.objectContaining({ cell: 33, rectangle: { left: 100, top: 50, right: 132, bottom: 60 }, color: GRAY }),
              expect.objectContaining({ cell: 34, rectangle: { left: 119, top: 50, right: 151, bottom: 60 }, color: GRAY }),
            ],
            buttons: [],
            emptiesBuffer: false,
          },
        ],
        box: null,
        clickArea: null,
        bounds: { left: 100, top: 50, right: 151, bottom: 60 },
        extent: { bounds: { left: 100, top: 50, right: 143, bottom: 60 }, lines: [{ left: 100, top: 50, right: 143, bottom: 60 }], cuts: [null] },
        buffer: { used: 52, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false },
      });
    });

    it("should cut the glyphs of each font from its sheet", () => {
      expect(layoutText({ font: EFont.GOTHIC }).sheet).toBe(EFontSheet.FONT2);
      expect(layoutText({ font: EFont.SUBTITLES }).sheet).toBe(EFontSheet.FONT1);
      expect(layoutText({ font: EFont.MENU }).sheet).toBe(EFontSheet.FONT2);
      expect(layoutText({ font: EFont.PRICEDOWN }).sheet).toBe(EFontSheet.FONT1);
    });

    it("should put a text with a box, a shadow, a button and a color together", () => {
      const layout = layoutText({ text: "A~u~B~n~~r~C", useBox: true, boxColor: 0x11223344, textSize: { x: 300, y: 0 }, shadow: 1 });

      expect(textsOf(layout)).toEqual(["A~u~B", "~r~C"]);
      expect(layout.box).toEqual({ rectangle: { left: 96, top: 46, right: 304, bottom: 72 }, color: 0x11223344 });
      expect(layout.prints.map(print => [print.kind, print.line, print.x, print.y])).toEqual([
        [EPrintKind.SHADOW, 0, 101, 51],
        [EPrintKind.LINE, 0, 100, 50],
        [EPrintKind.SHADOW, 1, 101, 60],
        [EPrintKind.LINE, 1, 100, 59],
      ]);
      expect(leftsOf(layout.prints[0])).toEqual([101, 128.5]);
      expect(leftsOf(layout.prints[1])).toEqual([100, 127.5]);
      expect(layout.prints[1]?.buttons).toEqual([{ rectangle: { left: 119, top: 51, right: 127.5, bottom: 59.5 }, button: EButton.UP, color: 0xFFFFFFFF, glyphsBefore: 1 }]);
      expect(layout.prints[2]?.glyphs[0]).toMatchObject({ rectangle: { left: 101, top: 60, right: 133, bottom: 70 }, color: 0x000000FF });
      expect(layout.prints[3]?.glyphs[0]).toMatchObject({ rectangle: { left: 100, top: 59, right: 132, bottom: 69 }, color: 0xB4191DFF });
      expect(layout.bounds).toEqual({ left: 96, top: 46, right: 304, bottom: 72 });
    });

    it("should print every line nine times with an outline", () => {
      const layout = layoutText({ text: "AB CD", alignment: EAlignment.CENTER, textSize: { x: 0, y: 60 }, outline: 1, useBox: true });

      expect(textsOf(layout)).toEqual(["AB ", "CD"]);
      expect(layout.prints).toHaveLength(18);
      expect(layout.prints.map(print => print.line)).toEqual([...Array.from({ length: 9 }).fill(0), ...Array.from({ length: 9 }).fill(1)]);
      expect(layout.prints[8]).toMatchObject({ kind: EPrintKind.LINE, x: 74, y: 50 });
      expect(layout.prints[17]).toMatchObject({ kind: EPrintKind.LINE, x: 86.5, y: 59 });
      expect(leftsOf(layout.prints[8])).toEqual([74, 94]);
      expect(leftsOf(layout.prints[17])).toEqual([86.5, 97.5]);
      expect(layout.box?.rectangle).toEqual({ left: 66, top: 46, right: 134, bottom: 72 });
      expect(layout.bounds).toEqual({ left: 66, top: 46, right: 134, bottom: 72 });
    });

    it("should bound the glyphs and their copies when there is no box", () => {
      expect(layoutText({ text: "AB CD", alignment: EAlignment.CENTER, textSize: { x: 0, y: 60 }, outline: 1 }).bounds).toEqual({
        left: 73,
        top: 49,
        right: 130.5,
        bottom: 70,
      });
      expect(layoutText({ text: "AB", shadow: 3 }).bounds).toEqual({ left: 100, top: 50, right: 154, bottom: 63 });
      expect(layoutText({ text: "~u~" }).bounds).toEqual({ left: 100, top: 51, right: 108.5, bottom: 59.5 });
    });

    it("should bound a box that is turned around the right way around", () => {
      const layout = layoutText({ text: "_", useBox: true, position: { x: 400, y: 50 }, textSize: { x: 200, y: 0 } });

      expect(layout.box?.rectangle).toEqual({ left: 396, top: 46, right: 204, bottom: 63 });
      expect(layout.bounds).toEqual({ left: 204, top: 46, right: 396, bottom: 63 });
    });

    it("should not bound the glyphs the game drops off the screen", () => {
      expect(layoutText({ text: "AB", position: { x: -1, y: 50 } }).bounds).toEqual({ left: 18, top: 50, right: 50, bottom: 60 });
    });

    it("should draw no box unless the TextDraw uses one", () => {
      expect(layoutText({ text: "AB", useBox: false }).box).toBeNull();
      expect(layoutText({ text: "AB", useBox: true }).box).not.toBeNull();
    });
  });

  describe("what shows of a text", () => {
    it("should count each glyph as wide as it is, and tell the lines without their copies", () => {
      const { extent } = layoutText({ text: "A~n~~r~BC", outline: 1 });

      // The pen goes 20 pixels for an A and 25 for a B with the outline, and an A, a B and a C are 19, 24 and 10 wide.
      expect(extent.lines).toEqual([{ left: 100, top: 50, right: 119, bottom: 60 }, { left: 100, top: 59, right: 135, bottom: 69 }]);
      expect(extent.bounds).toEqual({ left: 99, top: 49, right: 136, bottom: 70 });
    });

    it("should tell of a line the game draws nothing of that there is nothing", () => {
      expect(layoutText({ text: "A~n~_~n~B" }).extent.lines.map(line => line === null)).toEqual([false, true, false]);
      expect(layoutText({ text: "A", position: { x: 100, y: -5 } }).extent).toEqual({ bounds: null, lines: [null], cuts: [null] });
    });

    it("should count a button as wide as it is", () => {
      expect(layoutText({ text: "A~u~" }).extent.lines).toEqual([{ left: 100, top: 50, right: 127.5, bottom: 60 }]);
    });

    it("should leave glyphs with no width out beside a box, and count them where there is nothing else", () => {
      const box = { text: "AB", letterSize: { x: 0, y: 1 }, textSize: { x: 90, y: 0 } };

      expect(layoutText({ ...box, useBox: true }).extent.bounds).toEqual({ left: 94, top: 46, right: 96, bottom: 63 });
      expect(layoutText({ ...box, useBox: false }).extent.bounds).toEqual({ left: 100, top: 50, right: 100, bottom: 60 });
    });
  });

  describe("for text that draws nothing", () => {
    it("should draw nothing of an empty text, and store no click area for it", () => {
      expect(layoutTextDraw(make({ text: "", useBox: true, selectable: true }), DATA, CANVAS)).toEqual({
        kind: ELayoutKind.TEXT,
        sheet: EFontSheet.FONT1,
        lines: [],
        prints: [],
        box: null,
        clickArea: null,
        bounds: null,
        extent: { bounds: null, lines: [], cuts: [] },
        buffer: EMPTY_FONT_BUFFER,
      });
    });

    it("should draw nothing of a text that starts with an asterisk, and store a click area for it", () => {
      const layout = layoutText({ text: "*AB", useBox: true, selectable: true, textSize: { x: 300, y: 20 } });

      expect(layout).toMatchObject({ lines: [], prints: [], box: null, bounds: null });
      expect(layout.clickArea).toEqual({ left: 100, top: 50, right: 300, bottom: 70 });
    });

    it("should draw a text that has an asterisk anywhere else", () => {
      expect(textsOf(layoutText({ text: "A*B" }))).toEqual(["A*B"]);
    });

    it("should draw a box and no glyph for one underscore", () => {
      const layout = layoutText({ text: "_", useBox: true, textSize: { x: 300, y: 0 } });

      expect(textsOf(layout)).toEqual(["_"]);
      expect(layout.prints).toHaveLength(1);
      expect(layout.prints[0]?.glyphs).toEqual([]);
      expect(layout.box?.rectangle).toEqual({ left: 96, top: 46, right: 304, bottom: 63 });
      expect(layout.bounds).toEqual({ left: 96, top: 46, right: 304, bottom: 63 });
    });

    it("should draw a box of 8 pixels and no line for a text that ends in a space", () => {
      const layout = layoutText({ text: "AB ", useBox: true, textSize: { x: 300, y: 0 } });

      expect(layout.lines).toEqual([]);
      expect(layout.prints).toEqual([]);
      expect(layout.box?.rectangle).toEqual({ left: 96, top: 46, right: 304, bottom: 54 });
    });

    it("should draw nothing of blanks alone when there is no box", () => {
      const layout = layoutText({ text: "_ _" });

      expect(textsOf(layout)).toEqual(["_ _"]);
      expect(layout.bounds).toBeNull();
    });
  });

  describe("for a text the client changes", () => {
    it("should lay out the message the client puts in place of a text whose tildes do not pair up", () => {
      expect(textsOf(layoutText({ text: "A~" }))).toEqual(["Error: unmatched tilde"]);
      expect(textsOf(layoutText({ text: `~${"a".repeat(24)}~` }))).toEqual(["Error: unmatched tilde"]);
    });

    it("should lay out the message the client puts in place of a long text with a key token", () => {
      expect(textsOf(layoutText({ text: `~k~~PED_SPRINT~${"_".repeat(250)}` }))).toEqual(["Error: can't use k-codes in long string"]);
    });

    it("should put the names of keys in place of key tokens", () => {
      const layout = layoutTextDraw(make({ text: "~k~~PED_SPRINT~ B" }), DATA, CANVAS, { PED_SPRINT: "A" });

      invariant(layout?.kind === ELayoutKind.TEXT, "the TextDraw draws text");

      expect(textsOf(layout)).toEqual(["A B"]);
      expect(leftsOf(layout.prints[0])).toEqual([100, 125]);
    });

    it("should show nothing for a key that is given no name, and nothing at all when that leaves the text empty", () => {
      expect(textsOf(layoutText({ text: "A~k~~PED_SPRINT~B" }))).toEqual(["AB"]);
      expect(layoutText({ text: "~k~~PED_SPRINT~", useBox: true, selectable: true, textSize: { x: 300, y: 20 } })).toMatchObject({
        lines: [],
        box: null,
        clickArea: { left: 100, top: 50, right: 300, bottom: 70 },
      });
    });

    it("should take a key token out with one byte more when it names no action, which leaves a tilde with no partner", () => {
      expect(textsOf(layoutText({ text: "~k~~JUMP~A" }))).toEqual(["JUMP~A"]);
    });

    it("should not put a name in the text where the client found no key token", () => {
      const layout = layoutTextDraw(make({ text: "~r~k~wPED_SPRINT~" }), DATA, CANVAS, { PED_SPRINT: "A" });

      invariant(layout?.kind === ELayoutKind.TEXT, "the TextDraw draws text");

      expect(textsOf(layout)).toEqual(["~r~k~wPED_SPRINT~"]);
    });

    it("should lay out a text that holds a character with no byte without that character", () => {
      expect(textsOf(layoutText({ text: "A\u4E2DB" }))).toEqual(["AB"]);
    });
  });

  describe("for a text of 800 bytes or more", () => {
    it("should lay out a text of 799 bytes", () => {
      expect(layoutTextDraw(make({ text: "_".repeat(799) }), DATA, CANVAS)).not.toBeNull();
    });

    it("should lay out nothing, whatever the font, since the client creates nothing", () => {
      expect(layoutTextDraw(make({ text: "_".repeat(800), selectable: true }), DATA, CANVAS)).toBeNull();
      expect(layoutTextDraw(make({ text: "_".repeat(800), selectable: true, font: EFont.SPRITE }), DATA, CANVAS)).toBeNull();
      expect(layoutTextDraw(make({ text: "_".repeat(800), selectable: true, font: EFont.PREVIEW }), DATA, CANVAS)).toBeNull();
    });
  });

  describe("for the click area", () => {
    it("should give one to a selectable TextDraw only", () => {
      expect(layoutText({ text: "AB", textSize: { x: 300, y: 20 }, selectable: true }).clickArea).toEqual({ left: 100, top: 50, right: 300, bottom: 70 });
      expect(layoutText({ text: "AB", textSize: { x: 300, y: 20 }, selectable: false }).clickArea).toBeNull();
      expect(layoutSprite({ selectable: false }).clickArea).toBeNull();
      expect(layoutPreview({ selectable: false }).clickArea).toBeNull();
    });

    it("should not make it the box", () => {
      const layout = layoutText({ text: "AB", useBox: true, textSize: { x: 300, y: 20 }, selectable: true });

      expect(layout.box?.rectangle).toEqual({ left: 96, top: 46, right: 304, bottom: 63 });
      expect(layout.clickArea).toEqual({ left: 100, top: 50, right: 300, bottom: 70 });
    });
  });

  describe("in the cases the reference predicts", () => {
    it("should lay out the centered example with the default shadow and a box", () => {
      const layout = layoutText(
        { ...EXAMPLE, text: "Hello World", position: { x: 320, y: 200 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 60 }, shadow: 2, useBox: true },
        QUOTED,
        FULL_HD,
      );

      expect(textsOf(layout)).toEqual(["Hello ", "World"]);
      expect(layout.box?.rectangle).toEqual({ left: 866, top: 478.142822265625, right: 1054, bottom: 534.7427978515625 });
      expect(layout.prints.map(print => [print.kind, print.x, print.y])).toEqual([
        [EPrintKind.SHADOW, 897.5999755859375, 486.9642639160156],
        [EPrintKind.LINE, 891.5999755859375, 482.142822265625],
        [EPrintKind.SHADOW, 896.8800048828125, 511.2642517089844],
        [EPrintKind.LINE, 890.8800048828125, 506.44281005859375],
      ]);
      expect(leftsOf(layout.prints[1])).toEqual([891.5999755859375, 923.2799682617188, 950.63995361328125, 963.5999755859375, 976.5599975585938]);
      expect(leftsOf(layout.prints[3])).toEqual([890.8800048828125, 935.52001953125, 965.760009765625, 987.3599853515625, 1000.3200073242188]);
      expect(layout.prints[3]?.glyphs.at(-1)?.rectangle).toEqual({ left: 1000.3200073242188, top: 506.44281005859375, right: 1046.4000244140625, bottom: 533.4428100585938 });
    });

    it("should drop the first letter of a text one unit left of the screen, and keep its shadow", () => {
      const layout = layoutText({ ...EXAMPLE, text: "Hello", position: { x: -1, y: 100 }, shadow: 2 }, QUOTED, FULL_HD);
      const [shadow, line] = layout.prints;

      expect(shadow?.glyphs.map(glyph => glyph.cell)).toEqual([40, 69, 76, 76, 79]);
      expect(shadow?.x).toBe(3);
      expect(line?.glyphs.map(glyph => glyph.cell)).toEqual([69, 76, 76, 79]);
      expect(line?.x).toBe(-3);
    });

    it("should drop every letter of a text one unit above the screen, and keep their shadows", () => {
      const layout = layoutText({ ...EXAMPLE, text: "Hello", position: { x: 100, y: -1 }, shadow: 2 }, QUOTED, FULL_HD);
      const [shadow, line] = layout.prints;

      expect(shadow?.glyphs).toHaveLength(5);
      expect(shadow?.y).toBe(2.4106621742248535);
      expect(line?.glyphs).toHaveLength(0);
      expect(line?.y).toBe(-2.4107666015625);
    });

    it("should drop the letters of a text at the top of a screen 768 pixels high, and keep them on one 1080 high", () => {
      const init = { ...EXAMPLE, text: "Hello", position: { x: 100, y: 0 }, shadow: 2 };
      const low = layoutText(init, QUOTED, { width: 1024, height: 768 });
      const high = layoutText(init, QUOTED, FULL_HD);

      expect(low.prints.map(print => [print.y, print.glyphs.length])).toEqual([[3.4285106658935547, 5], [-0.00006103515625, 0]]);
      expect(high.prints.map(print => [print.y, print.glyphs.length])).toEqual([[4.8214287757873535, 5], [0, 5]]);
    });

    it("should give two tokens before a long word an empty line on top and a box two lines high", () => {
      const init = { ...EXAMPLE, position: { x: 100, y: 100 }, textSize: { x: 120, y: 0 }, useBox: true };
      const two = layoutText({ ...init, text: "~r~~h~Hello" }, QUOTED, FULL_HD);
      const one = layoutText({ ...init, text: "~r~Hello" }, QUOTED, FULL_HD);

      expect(textsOf(two)).toEqual(["~r~~h~", "~h~Hello"]);
      expect(two.box?.rectangle).toEqual({ left: 296, top: 237.0714111328125, right: 364, bottom: 293.6714172363281 });
      expect(textsOf(one)).toEqual(["~r~Hello"]);
      expect(one.box?.rectangle).toEqual({ left: 296, top: 237.0714111328125, right: 364, bottom: 269.37139892578125 });
    });

    it("should draw the box of an underscore whose text size is left of its position from pixel 604 to pixel 1196", () => {
      const layout = layoutText({ ...EXAMPLE, text: "_", position: { x: 400, y: 100 }, textSize: { x: 200, y: 0 }, useBox: true }, QUOTED, FULL_HD);

      expect(layout.box?.rectangle).toEqual({ left: 1196, top: 237.0714111328125, right: 604, bottom: 269.37139892578125 });
    });

    it("should start the box of text aligned to the right off the left of the screen, whatever its text size", () => {
      for (const size of [0, 200, 400]) {
        const layout = layoutText(
          { ...EXAMPLE, text: "Hello", position: { x: 400, y: 100 }, textSize: { x: size, y: 0 }, alignment: EAlignment.RIGHT, useBox: true },
          QUOTED,
          FULL_HD,
        );

        expect(layout.box?.rectangle).toEqual({ left: -4, top: 237.0714111328125, right: 1204, bottom: 269.37139892578125 });
        expect(layout.lines[0]?.x).toBe(1084.800048828125);
      }
    });

    it("should draw no letters and a box 8 pixels high for a text that ends in a space", () => {
      const layout = layoutText({ ...EXAMPLE, text: "Hello ", position: { x: 100, y: 100 }, textSize: { x: 300, y: 0 }, useBox: true }, QUOTED, FULL_HD);

      expect(layout.prints).toEqual([]);
      expect(layout.box?.rectangle).toEqual({ left: 296, top: 237.0714111328125, right: 904, bottom: 245.0714111328125 });
    });

    it("should draw nothing at all for a text that starts with an asterisk", () => {
      const layout = layoutText({ ...EXAMPLE, text: "*Hello", position: { x: 100, y: 100 }, textSize: { x: 300, y: 0 }, useBox: true }, QUOTED, FULL_HD);

      expect(layout).toMatchObject({ lines: [], prints: [], box: null, bounds: null });
    });
  });

  describe("in the font buffer", () => {
    it("should leave the buffer as the text found it when the game prints nothing of the text", () => {
      const found: IFontBuffer = { used: 216, sheet: EFontSheet.FONT2, endsOnCopy: false, emptiedOnCopy: true };

      expect(layoutText({ text: "" }, DATA, CANVAS, found).buffer).toBe(found);
      expect(layoutText({ text: "*AB" }, DATA, CANVAS, found).buffer).toBe(found);
      expect(layoutText({ text: "AB " }, DATA, CANVAS, found).buffer).toBe(found);
    });

    it("should print the five TextDraws of the reference's example into one buffer, which the line of the fourth empties", () => {
      const layouts: Array<ITextLayout> = [];

      for (const y of [70, 90, 110, 130, 150]) {
        layouts.push(layoutText({ text: "A".repeat(20), position: { x: 100, y }, shadow: 2, useBox: true }, DATA, CANVAS, layouts.at(-1)?.buffer));
      }

      expect(layouts.map(layout => layout.buffer.used)).toEqual([144, 288, 432, 72, 216]);
      expect(layouts.map(layout => layout.prints.map(print => print.emptiesBuffer))).toEqual([
        [false, false],
        [false, false],
        [false, false],
        [false, true],
        [false, false],
      ]);
      expect(layouts.map(layout => layout.buffer.emptiedOnCopy)).toEqual([false, false, false, true, true]);
    });

    it("should lighten the second line of an outlined text from the color of the text, since its first line hands no color on", () => {
      const layout = layoutText({ text: "~b~~h~~h~Line one~n~Line two", outline: 1 });

      expect(textsOf(layout)).toEqual(["~b~~h~~h~Line one", "~h~Line two"]);
      expect(layout.lines.map(line => line.color)).toEqual([GRAY, GRAY]);
      expect(layout.prints[8]?.glyphs.map(glyph => glyph.color)).toEqual(Array.from({ length: 7 }).fill(0x7087FFFF));
      expect(layout.prints[17]?.glyphs.map(glyph => glyph.color)).toEqual(Array.from({ length: 7 }).fill(0xFFFFFFFF));
      expect(layout.prints.map(print => print.emptiesBuffer).flatMap((empties, index) => empties ? [index] : [])).toEqual([7, 15]);
      expect(layout.buffer).toEqual({ used: 180, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: true });
    });

    it("should lighten the second line of a text with a shadow from the color its first line ended in", () => {
      const layout = layoutText({ text: "~b~~h~~h~Line one~n~Line two", shadow: 2 });

      expect(layout.lines.map(line => line.color)).toEqual([GRAY, 0x7087FFFF]);
      expect(layout.prints[3]?.glyphs.map(glyph => glyph.color)).toEqual(Array.from({ length: 7 }).fill(0xA8CAFFFF));
      expect(layout.buffer).toEqual({ used: 256, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false });
    });

    it("should lighten every line of a wrapped text after a lighter token when it has a shadow, and none when it has an outline", () => {
      const shadow = layoutText({ text: "~r~~h~A B C", textSize: { x: 130, y: 0 }, shadow: 1, color: 0x0A141E80 });
      const outline = layoutText({ text: "~r~~h~AAAA BBBB CCCC", textSize: { x: 200, y: 0 }, outline: 1, color: 0x0A141E80 });

      expect(shadow.prints.filter(print => print.kind === EPrintKind.LINE).map(print => print.glyphs[0]?.color)).toEqual([0xFF252B80, 0xFF374080, 0xFF526080]);
      expect(outline.prints.filter(print => print.kind === EPrintKind.LINE).map(print => print.glyphs[0]?.color)).toEqual([0xFF252B80, 0x0F1E2D80, 0x0F1E2D80]);
    });

    it("should draw the glyph too many of an empty first line only when another text waits in the buffer", () => {
      const alone = layoutText({ text: "~n~A", font: EFont.PRICEDOWN });
      const second = layoutText({ text: "~n~A", font: EFont.PRICEDOWN, position: { x: 100, y: 100 } }, DATA, CANVAS, alone.buffer);

      expect(alone.prints.map(print => print.glyphs.map(glyph => glyph.cell))).toEqual([[], [155]]);
      expect(second.prints.map(print => print.glyphs.map(glyph => glyph.cell))).toEqual([[224], [155]]);
      expect(second.buffer.used).toBe(208);
    });

    it("should empty the buffer for a text that is drawn from the other sheet", () => {
      const first = layoutText({ text: "AB" });
      const second = layoutText({ text: "CD", font: EFont.GOTHIC }, DATA, CANVAS, first.buffer);
      const third = layoutText({ text: "EF", font: EFont.PRICEDOWN }, DATA, CANVAS, second.buffer);

      expect([first, second, third].map(layout => layout.prints[0]?.emptiesBuffer)).toEqual([false, true, true]);
      expect([first, second, third].map(layout => layout.buffer)).toEqual([
        { used: 52, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false },
        { used: 52, sheet: EFontSheet.FONT2, endsOnCopy: false, emptiedOnCopy: false },
        { used: 52, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false },
      ]);
    });
  });

  describe("for a sprite or a model preview that holds no texture slot", () => {
    it("should lay out its text in place of its picture: a line with no glyph, its box and the click area of text", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW] as const) {
        const textdraw = make({ font, text: "hud:radardisc", useBox: true, boxColor: 0x11223344, textSize: { x: 160, y: 30 }, selectable: true });

        expect(layoutTextDraw(textdraw, DATA, CANVAS, {}, EMPTY_FONT_BUFFER, false)).toEqual({
          kind: ELayoutKind.TEXT,
          sheet: font,
          lines: [{ bytes: Array.from("hud:radardisc", character => character.charCodeAt(0)), x: 100, y: 50, width: 100, color: GRAY, size: 13, buffer: EMPTY_FONT_BUFFER }],
          prints: [{ kind: EPrintKind.LINE, line: 0, x: 100, y: 50, glyphs: [], buttons: [], emptiesBuffer: false }],
          box: { rectangle: { left: 96, top: 46, right: 164, bottom: 63 }, color: 0x11223344 },
          clickArea: { left: 100, top: 50, right: 160, bottom: 80 },
          bounds: { left: 96, top: 46, right: 164, bottom: 63 },
          extent: { bounds: { left: 96, top: 46, right: 164, bottom: 63 }, lines: [null], cuts: [null] },
          buffer: { used: 64, sheet: font, endsOnCopy: false, emptiedOnCopy: false },
        });
      }
    });

    it("should lay out the picture of a sprite and of a model preview unless it is told that they hold no slot", () => {
      expect(layoutTextDraw(make({ font: EFont.SPRITE, text: "hud:radardisc" }), DATA, CANVAS)?.kind).toBe(ELayoutKind.SPRITE);
      expect(layoutTextDraw(make({ font: EFont.PREVIEW }), DATA, CANVAS)?.kind).toBe(ELayoutKind.PREVIEW);
      expect(layoutTextDraw(make({ font: EFont.SPRITE, text: "hud:radardisc" }), DATA, CANVAS, {}, EMPTY_FONT_BUFFER, true)?.kind).toBe(ELayoutKind.SPRITE);
    });

    it("should lay text out the same whatever it is told of a slot, which text takes none of", () => {
      const textdraw = make({ text: "AB~n~C", useBox: true, shadow: 2, selectable: true });

      expect(layoutTextDraw(textdraw, DATA, CANVAS, {}, EMPTY_FONT_BUFFER, false)).toEqual(layoutTextDraw(textdraw, DATA, CANVAS));
    });

    it("should lay out nothing for a text of 800 bytes or more, with a slot or without one", () => {
      expect(layoutTextDraw(make({ font: EFont.SPRITE, text: "a".repeat(800) }), DATA, CANVAS, {}, EMPTY_FONT_BUFFER, false)).toBeNull();
    });

    it("should make its box as high as the lines its text breaks into, with no width for any glyph", () => {
      expect(layoutSlotless({ text: "hud:radardisc", useBox: true }).box?.rectangle).toEqual({ left: 96, top: 46, right: 1284, bottom: 63 });
      expect(layoutSlotless({ text: "A B C", useBox: true, textSize: { x: 160, y: 0 } }).box?.rectangle).toEqual({ left: 96, top: 46, right: 164, bottom: 63 });
      expect(layoutSlotless({ text: "A B C", useBox: true, textSize: { x: 60, y: 0 } }).box?.rectangle).toEqual({ left: 96, top: 46, right: 64, bottom: 81 });
      expect(layoutSlotless({ text: "A~n~B", useBox: true, alignment: EAlignment.CENTER, textSize: { x: 0, y: 40 } }).box?.rectangle).toEqual({ left: 76, top: 46, right: 124, bottom: 72 });
    });

    it("should draw no box unless the TextDraw uses one, and bound nothing then", () => {
      expect(layoutSlotless({ text: "hud:radardisc" })).toMatchObject({ box: null, bounds: null });
    });

    it("should place the buttons of its text, and bound them with its box", () => {
      const layout = layoutSlotless({ text: "AB~u~", useBox: true, textSize: { x: 104, y: 0 } });

      expect(layout.prints.map(print => print.buttons)).toEqual([[{ rectangle: { left: 100, top: 51, right: 108.5, bottom: 59.5 }, button: EButton.UP, color: 0xFFFFFFFF, glyphsBefore: 0 }]]);
      expect(layout.bounds).toEqual({ left: 96, top: 46, right: 108.5, bottom: 63 });
    });

    it("should print nothing of a text that ends in a space, draw a box of 8 pixels for it and leave the buffer alone", () => {
      const found: IFontBuffer = { used: 72, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: true };
      const layout = layoutSlotless({ text: "hud:radardisc ", useBox: true, textSize: { x: 160, y: 0 } }, found);

      expect(layout.lines).toEqual([]);
      expect(layout.prints).toEqual([]);
      expect(layout.box?.rectangle).toEqual({ left: 96, top: 46, right: 164, bottom: 54 });
      expect(layout.buffer).toBe(found);
    });

    it("should draw nothing of a text that is empty or starts with an asterisk, and leave the buffer alone", () => {
      const found: IFontBuffer = { used: 72, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false };

      for (const text of ["", "*hud:radardisc"]) {
        expect(layoutSlotless({ text, useBox: true }, found)).toMatchObject({ lines: [], prints: [], box: null, bounds: null, buffer: found });
      }
    });

    it("should go through the font buffer as text of a sheet of its own, which empties a buffer that holds any other text", () => {
      const found: IFontBuffer = { used: 72, sheet: EFontSheet.FONT1, endsOnCopy: true, emptiedOnCopy: false };
      const layout = layoutSlotless({ text: "hud:radardisc", shadow: 2 }, found);

      expect(layout.prints.map(print => [print.kind, print.emptiesBuffer])).toEqual([[EPrintKind.SHADOW, true], [EPrintKind.LINE, false]]);
      expect(layout.buffer).toEqual({ used: 128, sheet: EFont.SPRITE, endsOnCopy: false, emptiedOnCopy: true });
    });

    it("should have the text that is printed after it find its text in the buffer, and empty the buffer of it", () => {
      const sprite = layoutSlotless({ text: "hud:radardisc" });
      const text = layoutText({ text: "~u~A" }, DATA, CANVAS, sprite.buffer);

      expect(text.prints.map(print => print.emptiesBuffer)).toEqual([true]);
      expect(text.buffer).toEqual({ used: 56, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false });
    });

    it("should put the names of keys in its text, and print nothing when that leaves it empty", () => {
      const textdraw = make({ font: EFont.PREVIEW, text: "~k~~PED_SPRINT~", useBox: true });
      const unnamed = layoutTextDraw(textdraw, DATA, CANVAS, {}, EMPTY_FONT_BUFFER, false);
      const named = layoutTextDraw(textdraw, DATA, CANVAS, { PED_SPRINT: "A B" }, EMPTY_FONT_BUFFER, false);

      expect(unnamed).toMatchObject({ lines: [], box: null });
      expect(named).toMatchObject({ lines: [{ bytes: [65, 32, 66] }], box: { rectangle: { left: 96, top: 46, right: 1284, bottom: 63 } } });
    });

    it("should store the click area of text for it, by its alignment, and none when its text is empty", () => {
      const init = { selectable: true, position: { x: 320, y: 200 }, textSize: { x: 20, y: 100 }, alignment: EAlignment.CENTER };

      expect(layoutSlotless({ ...init, text: "hud:radardisc" }).clickArea).toEqual({ left: 270, top: 200, right: 370, bottom: 220 });
      expect(layoutSlotless({ ...init, text: "" }).clickArea).toBeNull();
      expect(layoutSlotless({ ...init, text: "hud:radardisc", selectable: false }).clickArea).toBeNull();
    });
  });

  describe("for a sprite", () => {
    it("should give its rectangle, its tint, the texture it names and its bounds", () => {
      const textdraw = make({ font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 50, y: 50 }, color: 0x11223344 });

      expect(layoutTextDraw(textdraw, DATA, FULL_HD)).toEqual({
        kind: ELayoutKind.SPRITE,
        rectangle: { left: 300, top: 241.071441650390625, right: 450, bottom: 361.6071472167969 },
        color: 0x11223344,
        name: { library: "hud", texture: "radardisc", dictionary: "hud", source: ESpriteSource.HUD },
        clickArea: null,
        bounds: { left: 300, top: 241.071441650390625, right: 450, bottom: 361.6071472167969 },
      });
    });

    it("should turn its rectangle around for a size below zero, and bound it the right way around", () => {
      const layout = layoutSprite({ text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: -50, y: -50 }, selectable: true });

      expect(layout.rectangle).toEqual({ left: 300, top: 241.071441650390625, right: 150, bottom: 120.53572082519531 });
      expect(layout.bounds).toEqual({ left: 150, top: 120.53572082519531, right: 300, bottom: 241.071441650390625 });
      expect(layout.clickArea).toEqual({ left: 300, top: 241, right: 150, bottom: 120 });
    });

    it("should name no texture for a text the client loads none for, and keep its rectangle and its click area", () => {
      const layout = layoutSprite({ text: "no colon", position: { x: 100, y: 100 }, textSize: { x: 50, y: 50 }, selectable: true });

      expect(layout.name).toBeNull();
      expect(layout.rectangle).toEqual({ left: 300, top: 241.071441650390625, right: 450, bottom: 361.6071472167969 });
      expect(layout.clickArea).toEqual({ left: 300, top: 241, right: 450, bottom: 361 });
    });

    it("should not read what only text reads", () => {
      const plain = layoutSprite({ text: "hud:radardisc" });
      const other = layoutSprite({ text: "hud:radardisc", letterSize: { x: 3, y: 3 }, alignment: EAlignment.RIGHT, useBox: true, shadow: 4, outline: 2, proportional: false });

      expect(other).toEqual(plain);
    });
  });

  describe("for a model preview", () => {
    it("should give its rectangle, its tint, its background color and what it shows", () => {
      const textdraw = make({
        font: EFont.PREVIEW,
        position: { x: 100, y: 100 },
        textSize: { x: 50, y: 50 },
        color: 0xFFFFFFFF,
        backgroundColor: 0x00000080,
        preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 1.5, vehicleColors: [3, 6] },
      });

      expect(layoutTextDraw(textdraw, DATA, FULL_HD)).toEqual({
        kind: ELayoutKind.PREVIEW,
        rectangle: { left: 300, top: 241.071441650390625, right: 450, bottom: 361.6071472167969 },
        color: 0xFFFFFFFF,
        backgroundColor: 0x00000080,
        preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 1.5, vehicleColors: [3, 6] },
        clickArea: null,
        bounds: { left: 300, top: 241.071441650390625, right: 450, bottom: 361.6071472167969 },
      });
    });

    it("should read the model and the vehicle colors as signed 16-bit numbers", () => {
      expect(layoutPreview({ preview: { model: 65535, vehicleColors: [65535, 32768] } }).preview).toMatchObject({ model: -1, vehicleColors: [-1, -32768] });
      expect(layoutPreview({ preview: { model: 40000, vehicleColors: [-1, 126] } }).preview).toMatchObject({ model: -25536, vehicleColors: [-1, 126] });
      expect(layoutPreview({ preview: { model: -2000 } }).preview.model).toBe(-2000);
    });

    it("should read the rotation and the zoom as 32-bit floats", () => {
      const { preview } = layoutPreview({ preview: { rotation: { x: 0.1, y: -22.3, z: 359.9 }, zoom: 0.7 } });

      expect(preview.rotation).toEqual({ x: Math.fround(0.1), y: Math.fround(-22.3), z: Math.fround(359.9) });
      expect(preview.zoom).toBe(Math.fround(0.7));
    });

    it("should turn its rectangle around for a size below zero, and bound it the right way around", () => {
      const layout = layoutPreview({ position: { x: 100, y: 100 }, textSize: { x: 50, y: -50 }, selectable: true });

      expect(layout.rectangle).toEqual({ left: 300, top: 241.071441650390625, right: 450, bottom: 120.53572082519531 });
      expect(layout.bounds).toEqual({ left: 300, top: 120.53572082519531, right: 450, bottom: 241.071441650390625 });
      expect(layout.clickArea).toEqual({ left: 300, top: 241, right: 450, bottom: 120 });
    });

    it("should not read its text", () => {
      expect(layoutPreview({ text: "~" })).toEqual(layoutPreview({ text: "hud:radardisc" }));
    });
  });
});
