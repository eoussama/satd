import type { TRun } from "@satd/layout";

import type { ICardState } from "../../src/types/card-state.type.ts";
import type { ITexture, ITextureTable } from "../../src/types/texture.type.ts";

import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, EButton, EFlushCause, getRuns } from "@satd/layout";
import { createTextDraw } from "@satd/model";
import { DEFAULT_FRAME_STATE, ETextureAddress } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { ERunMode } from "../../src/enums/run-mode.enum.ts";
import { findTexture, followRuns, getRunMode } from "../../src/helpers/card-state.helper.ts";
import { boxOf, buttonOf, flushOf, glyphOf, listOf, previewOf, rectangleOf, spriteOf, WHITE } from "../builders/command.builder.ts";



const SQUARE = rectangleOf(0, 0, 4, 4);

/**
 * @description
 * What the game has set on a frame that shows the HUD, before it paints anything
 */
const START: ICardState = { blending: true, address: ETextureAddress.CLAMP, linear: true };

/**
 * @description
 * Make a texture
 *
 * @param hasAlpha - Whether the game flags it as having alpha
 * @returns The texture
 */
function textureOf(hasAlpha: boolean): ITexture {
  return { handle: {}, width: 4, height: 4, isAlphaMap: false, hasAlpha };
}

describe("followRuns", () => {
  it("should tell each run with its number, the place of its first command, and what is set when the game comes to it", () => {
    const told: Array<[TRun, number, number, boolean, boolean]> = [];
    const commands = [boxOf(SQUARE, WHITE), spriteOf(SQUARE), glyphOf(SQUARE), boxOf(SQUARE, WHITE), buttonOf(SQUARE, EButton.UP), glyphOf(SQUARE), buttonOf(SQUARE, EButton.UP)];

    followRuns(listOf(commands, [flushOf(EFlushCause.FULL, 2, 3), flushOf(EFlushCause.END, 4, 7)]), { ...DEFAULT_FRAME_STATE, blending: false }, (run, index, place, { blending, linear }) => told.push([run, index, place, blending, linear]));

    expect(told.map(([run]) => run)).toEqual(commands);
    expect(told.map(([, index, place]) => [index, place])).toEqual([0, 1, 2, 3, 4, 5, 6].map(number => [number, number]));

    // A box switches the blending off, and emptying the font buffer switches it on.
    expect(told.map(([, , , blending]) => blending)).toEqual([false, false, true, true, true, true, true]);

    // The text that is left at the end is read from the nearest texel until the font code draws glyphs.
    expect(told.map(([, , , , linear]) => linear)).toEqual([true, true, true, true, false, true, true]);
  });

  it("should count the glyphs of a run, and hold the read at the edge for the text that is left at the end", () => {
    const list = buildDisplayList([createTextDraw({ id: "a", name: "a", text: "ABC", shadow: 0 }), createTextDraw({ id: "b", name: "b", text: "_", useBox: true }), createTextDraw({ id: "c", name: "c", text: "DE", shadow: 0 })], APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const told: Array<[number, string]> = [];

    followRuns(list, { ...DEFAULT_FRAME_STATE, address: ETextureAddress.WRAP }, (_, __, place, { address }) => told.push([place, address === ETextureAddress.WRAP ? "around" : "held"]));

    expect(getRuns(list)).toHaveLength(3);
    expect(told).toEqual([[0, "around"], [1, "held"], [4, "held"]]);
  });

  it("should mind times the buffer is emptied of nothing, one after the other and past the last command", () => {
    const told: Array<boolean> = [];

    followRuns(listOf([boxOf(SQUARE, WHITE), spriteOf(SQUARE)], [flushOf(EFlushCause.FULL, 1), flushOf(EFlushCause.SHEET, 1), flushOf(EFlushCause.END, 2)]), DEFAULT_FRAME_STATE, (_, __, ___, { blending, linear }) => told.push(blending, linear));

    expect(told).toEqual([true, true, true, true]);
  });
});

describe("findTexture", () => {
  const [sheet, sprite, preview, button] = [textureOf(true), textureOf(false), textureOf(true), textureOf(true)];
  const table: ITextureTable = { sheets: new Map([[EFontSheet.FONT1, sheet]]), sprites: new Map([["test:picture", sprite]]), previews: new Map([["preview", preview]]), buttons: new Map([[EButton.UP, button]]) };

  it("should look a texture up by the name a run uses", () => {
    const [run] = getRuns(buildDisplayList([createTextDraw({ id: "a", name: "a", text: "A" })], APPROXIMATE_FONT_DATA, { width: 640, height: 448 }));

    expect([run!, glyphOf(SQUARE), spriteOf(SQUARE), previewOf(SQUARE), buttonOf(SQUARE, EButton.UP)].map(each => findTexture(each, table))).toEqual([sheet, sheet, sprite, preview, button]);
  });

  it("should find none for a box and for a button the game has no picture of, which are flat", () => {
    expect(findTexture(boxOf(SQUARE, WHITE), table)).toBeNull();
    expect(findTexture(buttonOf(SQUARE, EButton.CROSS), table)).toBeNull();
  });

  it("should say when none is held under the name", () => {
    expect([glyphOf(SQUARE, undefined, WHITE, EFontSheet.FONT2), spriteOf(SQUARE, WHITE, "other"), previewOf(SQUARE, WHITE, "other"), buttonOf(SQUARE, EButton.DOWN)].map(run => findTexture(run, table))).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe("getRunMode", () => {
  const around: ICardState = { blending: false, address: ETextureAddress.WRAP, linear: false };

  it("should blend a box unless it hides all of what lies behind it, whatever is set", () => {
    for (const state of [START, around]) {
      expect(getRunMode(boxOf(SQUARE, 0x112233FF), state, null)).toBe(0);
      expect(getRunMode(boxOf(SQUARE, 0x112233FE), state, null)).toBe(ERunMode.BLENDED);
    }
  });

  it("should blend a sprite while the game blends, or when its texture has alpha", () => {
    expect(getRunMode(spriteOf(SQUARE), START, textureOf(false))).toBe(ERunMode.BLENDED);
    expect(getRunMode(spriteOf(SQUARE), around, textureOf(false))).toBe(ERunMode.WRAP);
    expect(getRunMode(spriteOf(SQUARE), around, textureOf(true))).toBe(ERunMode.WRAP | ERunMode.BLENDED);
  });

  it("should always blend a glyph and a model preview, with the linear filter", () => {
    for (const run of [glyphOf(SQUARE), previewOf(SQUARE)]) {
      expect(getRunMode(run, START, textureOf(true))).toBe(ERunMode.BLENDED);
      expect(getRunMode(run, around, textureOf(true))).toBe(ERunMode.BLENDED | ERunMode.WRAP);
    }
  });

  it("should read the picture of a button with the filter that is set, and a button with no picture with none", () => {
    expect(getRunMode(buttonOf(SQUARE, EButton.UP), START, textureOf(true))).toBe(ERunMode.BLENDED);
    expect(getRunMode(buttonOf(SQUARE, EButton.UP), around, textureOf(true))).toBe(ERunMode.BLENDED | ERunMode.WRAP | ERunMode.NEAREST);
    expect(getRunMode(buttonOf(SQUARE, EButton.CROSS), around, null)).toBe(ERunMode.BLENDED);
  });
});
