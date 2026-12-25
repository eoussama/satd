import type { ITextDraw } from "@satd/model";

import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { ILaidTextDraw } from "../../src/types/laid-textdraw.type.ts";

import { EFontSheet } from "@satd/fonts";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { GLYPH_RUN } from "../../src/consts/display.const.ts";
import { layoutTextDrawFrom } from "../../src/helpers/laid.helper.ts";
import { cutPieces, isFontSheet } from "../../src/helpers/piece.helper.ts";
import { MADE_UP_FONT_DATA } from "../builders/random.builder.ts";



/**
 * @description
 * Lay a text out by itself, with no shadow unless told otherwise
 *
 * @param init - Whatever differs from a TextDraw that says "ABCDEFGH"
 * @param buffer - The font buffer, as it finds it
 * @returns The text, as it is laid out
 */
function lay(init: Partial<ITextDraw> = {}, buffer: IFontBuffer = EMPTY_FONT_BUFFER): ILaidTextDraw {
  return layoutTextDrawFrom(null, createTextDraw({ id: "a", name: "a", text: "ABCDEFGH", position: { x: 100, y: 50 }, shadow: 0, ...init }), MADE_UP_FONT_DATA, { width: 640, height: 448 }, {}, buffer);
}

describe("isFontSheet", () => {
  it("should hold for the two sheets, and not for a font the game has none for", () => {
    expect([EFontSheet.FONT1, EFontSheet.FONT2, EFont.SPRITE, EFont.PREVIEW].map(sheet => isFontSheet(sheet))).toEqual([true, true, false, false]);
  });
});

describe("cutPieces", () => {
  it("should be one piece for a text the font buffer has room for, with its glyphs in one run", () => {
    const laid = lay({ shadow: 2 });

    expect(cutPieces(laid)).toEqual([{
      emptiesBuffer: false,
      from: 0,
      to: 2,
      run: { kind: GLYPH_RUN, textdrawId: "a", sheet: EFontSheet.FONT1, first: 0, count: 16, places: laid.place?.placed?.places, textures: laid.place?.placed?.glyphs.textures, colors: laid.place?.placed?.glyphs.colors },
    }]);
  });

  it("should be cut where the game empties the buffer, between two prints of an outlined line too", () => {
    expect(cutPieces(lay({ outline: 1 })).map(({ emptiesBuffer, from, to, run }) => [emptiesBuffer, from, to, run?.first, run?.count])).toEqual([[false, 0, 8, 0, 64], [true, 8, 9, 64, 8]]);
  });

  it("should tell that the buffer is emptied for the first print, of text of another sheet", () => {
    expect(cutPieces(lay({}, { used: 52, sheet: EFontSheet.FONT2, endsOnCopy: false, emptiedOnCopy: false }))).toMatchObject([{ emptiesBuffer: true, from: 0, to: 1 }]);
  });

  it("should have no run for prints that draw no glyph, nor for a text that is printed line by line", () => {
    expect(cutPieces(lay({ text: "_" }))).toEqual([{ emptiesBuffer: false, from: 0, to: 1, run: null }]);
    expect(cutPieces(lay({ text: "A~u~" }))).toEqual([{ emptiesBuffer: false, from: 0, to: 1, run: null }]);
  });

  it("should be nothing for a text that is not printed, and for a picture", () => {
    expect(cutPieces(lay({ text: "" }))).toEqual([]);
    expect(cutPieces(lay({ font: EFont.SPRITE, text: "hud:radardisc" }))).toEqual([]);
  });
});
