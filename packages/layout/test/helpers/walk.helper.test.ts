import type { ITextDraw } from "@satd/model";

import type { IFontState } from "../../src/types/font-state.type.ts";
import type { ILine } from "../../src/types/line.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { encodeText, getFontSource, getGlyphQuad } from "@satd/fonts";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { toFontState } from "../../src/helpers/font-state.helper.ts";
import { getGlyphShare, readGlyphs, readText, readWalks } from "../../src/helpers/walk.helper.ts";
import { MADE_UP_FONT_DATA } from "../builders/random.builder.ts";



const RED = 0xB4191DFF;
const GRAY = 0xE1E1E1FF;
const BLACK = 0x000000FF;

/**
 * @description
 * Set the font state for a text with a letter size of 1 by 1 and no shadow on a screen the size of the canvas, unless told otherwise
 *
 * @param init - Whatever differs from that
 * @param hasSlot - Whether the client holds a texture slot for it, which only a sprite or a model preview can lack
 * @returns The state of the font code
 */
function stateOf(init: Partial<ITextDraw> = {}, hasSlot: boolean = true): IFontState {
  const state = toFontState(createTextDraw({ id: "a", name: "a", letterSize: { x: 1, y: 1 }, shadow: 0, ...init }), MADE_UP_FONT_DATA, { width: 640, height: 448 }, {}, hasSlot);

  invariant(isDefined(state), "the client prints the text");

  return state;
}

/**
 * @description
 * Make a line of a text, in gray unless told otherwise
 *
 * @param text - What it says
 * @param color - The color it starts in
 * @returns The line
 */
function lineOf(text: string, color: number = GRAY): ILine {
  const { bytes } = encodeText(text);

  return { bytes, x: 100, y: 50, width: 0, color, size: bytes.length, buffer: EMPTY_FONT_BUFFER };
}

describe("getGlyphShare", () => {
  const subtitles = getFontSource(EFont.SUBTITLES)!;
  const pricedown = getFontSource(EFont.PRICEDOWN)!;

  it("should be the width of the glyph over the 32 texels of its cell", () => {
    expect(getGlyphShare(40, subtitles, MADE_UP_FONT_DATA)).toBe((MADE_UP_FONT_DATA.tables[1].widths[40] ?? 0) / 32);
  });

  it("should take the width of the exclamation mark of font 3, which is drawn from the first cell, from where it is kept", () => {
    expect(getGlyphShare(0, pricedown, MADE_UP_FONT_DATA)).toBe(MADE_UP_FONT_DATA.tables[1].replacementSpace / 32);
  });

  it("should be the whole cell for a glyph that is wider, and for one the widths say nothing of", () => {
    const [first, second] = MADE_UP_FONT_DATA.tables;

    expect(getGlyphShare(40, subtitles, { tables: [first, { ...second, widths: second.widths.with(40, 50) }] })).toBe(1);
    expect(getGlyphShare(230, pricedown, MADE_UP_FONT_DATA)).toBe(1);
  });
});

describe("readWalks", () => {
  it("should tell the glyph of each byte, in the color the tokens before it leave, and how far the pen goes on", () => {
    const [walk] = readWalks(readText(stateOf(), []), [lineOf("A~r~B C")]);

    expect(walk?.steps?.map(({ cell, color, advance }) => [cell, color, advance])).toEqual([
      [33, GRAY, MADE_UP_FONT_DATA.tables[1].widths[33]],
      [34, RED, MADE_UP_FONT_DATA.tables[1].widths[34]],
      [null, RED, MADE_UP_FONT_DATA.tables[1].widths[0]],
      [35, RED, MADE_UP_FONT_DATA.tables[1].widths[35]],
    ]);
    expect(walk?.steps?.[0]).toMatchObject({ texture: getGlyphQuad(33), height: 10, share: (MADE_UP_FONT_DATA.tables[1].widths[33] ?? 0) / 32 });
    expect(walk?.steps?.[2]).toMatchObject({ texture: null, height: 0, share: 0 });
  });

  it("should count the glyph too many of a line that ends in a token", () => {
    expect(readWalks(readText(stateOf({ font: EFont.MENU }), []), [lineOf("A~r~")])[0]?.steps).toHaveLength(2);
  });

  it("should tell nothing of a line with a button, of one without a byte, and of a font with no sheet", () => {
    const read = readText(stateOf(), []);

    expect(readWalks(read, [lineOf("A~u~"), lineOf(""), lineOf("A")]).map(walk => walk.steps === null)).toEqual([true, true, false]);
    expect(readWalks(readText(stateOf({ font: EFont.SPRITE }, false), []), [lineOf("A")])[0]?.steps).toBeNull();
  });

  it("should not read a line again that says what it said, and give the same list back when none is another", () => {
    const read = readText(stateOf(), []);
    const first = readWalks(read, [lineOf("One"), lineOf("Two")]);

    expect(readWalks(read, [{ ...lineOf("One"), x: 3, y: 9 }, lineOf("Two")])).toBe(first);

    const second = readWalks(read, [lineOf("One"), lineOf("Too"), lineOf("Two")]);

    expect(second).not.toBe(first);
    expect(second[0]).toBe(first[0]);
    expect(second[2]).toEqual(first[1]);
  });

  it("should read a line again that starts in another color", () => {
    const read = readText(stateOf(), []);

    readWalks(read, [lineOf("One")]);

    expect(readWalks(read, [lineOf("One", RED)])[0]?.steps?.[0]?.color).toBe(RED);
  });
});

describe("readGlyphs", () => {
  it("should list the glyphs of each copy of a line in the background color, and then its own", () => {
    const read = readText(stateOf({ shadow: 2 }), []);
    const glyphs = readGlyphs(read, readWalks(read, [lineOf("A B"), lineOf("~r~C")]));

    expect(glyphs.cells).toEqual([33, 34, 33, 34, 35, 35]);
    expect(glyphs.colors).toEqual([BLACK, BLACK, GRAY, GRAY, BLACK, RED]);
    expect(glyphs.ends).toEqual([2, 4, 5, 6]);
    expect(glyphs.textures).toEqual(glyphs.cells.map(getGlyphQuad));
    expect(glyphs.shares).toEqual(glyphs.cells.map(cell => (MADE_UP_FONT_DATA.tables[1].widths[cell] ?? 0) / 32));
  });

  it("should list them once for as long as the lines are the same, and anew for others", () => {
    const read = readText(stateOf(), []);
    const walks = readWalks(read, [lineOf("AB")]);
    const glyphs = readGlyphs(read, walks);

    expect(readGlyphs(read, readWalks(read, [lineOf("AB")]))).toBe(glyphs);
    expect(readGlyphs(read, readWalks(read, [lineOf("ABC")])).cells).toEqual([33, 34, 35]);

    // The lines it had before are listed all the same, for a layout that is still held.
    expect(readGlyphs(read, walks)).toEqual(glyphs);
  });
});
