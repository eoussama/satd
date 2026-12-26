import type { ITextDraw } from "@satd/model";

import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { ILaidTextDraw } from "../../src/types/laid-textdraw.type.ts";

import { EFontSheet } from "@satd/fonts";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { GLYPH_RUN } from "../../src/consts/display.const.ts";
import { layoutTextDrawFrom } from "../../src/helpers/laid.helper.ts";
import { cutPieces, isFontSheet, toGlyphRun } from "../../src/helpers/piece.helper.ts";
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
  it("should be one piece for a text the font buffer has room for, with all of its glyphs", () => {
    expect(cutPieces(lay({ shadow: 2 }))).toEqual([{ emptiesBuffer: false, from: 0, to: 2, first: 0, count: 16 }]);
  });

  it("should be cut where the game empties the buffer, between two prints of an outlined line too", () => {
    expect(cutPieces(lay({ outline: 1 }))).toEqual([{ emptiesBuffer: false, from: 0, to: 8, first: 0, count: 64 }, { emptiesBuffer: true, from: 8, to: 9, first: 64, count: 8 }]);
  });

  it("should tell that the buffer is emptied for the first print, of text of another sheet", () => {
    expect(cutPieces(lay({}, { used: 52, sheet: EFontSheet.FONT2, endsOnCopy: false, emptiedOnCopy: false }))).toMatchObject([{ emptiesBuffer: true, from: 0, to: 1 }]);
  });

  it("should count no glyph for prints that draw none, nor for a text that is printed line by line", () => {
    expect(cutPieces(lay({ text: "_" }))).toEqual([{ emptiesBuffer: false, from: 0, to: 1, first: 0, count: 0 }]);
    expect(cutPieces(lay({ text: "A~u~" }))).toEqual([{ emptiesBuffer: false, from: 0, to: 1, first: 0, count: 0 }]);
  });

  it("should be nothing for a text that is not printed, and for a picture", () => {
    expect(cutPieces(lay({ text: "" }))).toEqual([]);
    expect(cutPieces(lay({ font: EFont.SPRITE, text: "hud:radardisc" }))).toEqual([]);
  });
});

describe("toGlyphRun", () => {
  it("should tell the glyphs with the arrays the text keeps them in", () => {
    const laid = lay({ shadow: 2 });
    const run = toGlyphRun(laid, 3, 9);

    expect(run).toEqual({ kind: GLYPH_RUN, textdrawId: "a", sheet: EFontSheet.FONT1, first: 3, count: 9, places: laid.place?.placed?.places, textures: laid.place?.placed?.glyphs.textures, colors: laid.place?.placed?.glyphs.colors });
    expect(run?.places).toBe(laid.place?.placed?.places);
  });

  it("should tell the same glyphs in the same run each time, and other glyphs in another", () => {
    const laid = lay({ shadow: 2 });
    const run = toGlyphRun(laid, 0, 16);

    expect(toGlyphRun(laid, 0, 8)).not.toBe(run);
    expect(toGlyphRun(laid, 0, 16)).toBe(run);
  });

  it("should be nothing for no glyph, for a text that is printed line by line, and for a picture", () => {
    expect(toGlyphRun(lay(), 0, 0)).toBeNull();
    expect(toGlyphRun(lay({ text: "A~u~" }), 0, 1)).toBeNull();
    expect(toGlyphRun(lay({ font: EFont.SPRITE, text: "hud:radardisc" }), 0, 1)).toBeNull();
  });
});
