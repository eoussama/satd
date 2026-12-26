import type { ITextDraw, TTextDrawInit } from "@satd/model";
import type { THandle } from "@satd/snap";

import type { IResizeFrame } from "../types/resize.type.ts";

import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { EHandle } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { layOut } from "../../test/layout.ts";
import { EResizeForm } from "../enums/resize-form.enum.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { getFrameRect, getResizeFrame, hasRoom } from "./frame.helper.ts";



const EVERY: ReadonlyArray<THandle> = Object.values(EHandle);
const BOX = { text: "_", useBox: true, position: { x: 100, y: 50 }, letterSize: { x: 0, y: 5 }, textSize: { x: 200, y: 0 } };
const WORDS = { text: "Hello big world", position: { x: 100, y: 50 }, letterSize: { x: 0.5, y: 2 } };

// Letters this small stay within the pixels the game adds around their box. Larger ones reach a little below it.
const LABEL = { ...WORDS, useBox: true, letterSize: { x: 0.5, y: 1 } };

/**
 * @description
 * Create the TextDraw of a test
 *
 * @param init - What differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit>): ITextDraw {
  return createTextDraw({ id: "a", name: "A", shadow: 0, ...init });
}

/**
 * @description
 * Read the frame of a TextDraw on a screen of 1920 by 1080
 *
 * @param init - What differs from the defaults
 * @returns The frame, or null when there is none
 */
function frameOf(init: Partial<TTextDrawInit>): IResizeFrame | null {
  const textdraw = make(init);

  return getResizeFrame(textdraw, layOut([textdraw], { data: TEST_FONT_DATA }));
}

describe("the frame of a TextDraw", () => {
  describe("the handles", () => {
    it("should all be there for a sprite, a model preview, a box and a text that wraps", () => {
      expect(frameOf({ font: EFont.SPRITE, textSize: { x: 10, y: 10 } })?.handles).toEqual(EVERY);
      expect(frameOf({ font: EFont.PREVIEW, textSize: { x: 10, y: 10 } })?.handles).toEqual(EVERY);
      expect(frameOf(BOX)?.handles).toEqual(EVERY);
      expect(frameOf({ ...WORDS, textSize: { x: 200, y: 0 } })?.handles).toEqual(EVERY);
      expect(frameOf(WORDS)?.handles).toEqual(EVERY);
    });

    it("should not be there on the left of a box aligned to the right, which is always the left of the screen", () => {
      const expected = [EHandle.TOP, EHandle.TOP_RIGHT, EHandle.RIGHT, EHandle.BOTTOM_RIGHT, EHandle.BOTTOM];

      expect(frameOf({ ...BOX, alignment: EAlignment.RIGHT })?.handles).toEqual(expected);
      expect(frameOf({ ...WORDS, useBox: true, alignment: EAlignment.RIGHT })?.handles).toEqual(expected);
    });

    it("should not be there on the sides of letters aligned to the right, which wrap at the left of the screen whatever their text size is", () => {
      expect(frameOf({ ...WORDS, position: { x: 500, y: 50 }, alignment: EAlignment.RIGHT })?.handles).toEqual(EVERY.filter(handle => handle !== EHandle.LEFT && handle !== EHandle.RIGHT));
    });

    it("should only be there on the sides of a box of no lines, whose height nothing changes", () => {
      // The game counts the lines of a box in one byte, in which 256 of them are none.
      const text = `${"~n~".repeat(255)}_`;

      expect(frameOf({ ...BOX, text })?.handles).toEqual([EHandle.RIGHT, EHandle.LEFT]);
      expect(frameOf({ ...BOX, text, alignment: EAlignment.RIGHT })?.handles).toEqual([EHandle.RIGHT]);
    });

    it("should be those of a box alone where its text is nothing but spaces, or empty", () => {
      expect(frameOf({ ...BOX, text: "  " })).toEqual(frameOf(BOX));
      expect(frameOf({ ...BOX, text: "" })).toEqual(frameOf(BOX));
    });

    it("should not be there at all for a TextDraw the game draws nothing of", () => {
      expect(frameOf({ text: "" })).toBeNull();
      expect(frameOf({ text: "_" })).toBeNull();
      expect(frameOf({ ...BOX, text: "*" })).toBeNull();
      expect(frameOf({ text: "x".repeat(900) })).toBeNull();
    });
  });

  describe("the rectangle", () => {
    it("should be the one the game draws, for whatever has no room of its own", () => {
      for (const init of [
        { font: EFont.SPRITE, position: { x: 90, y: 20 }, textSize: { x: -40, y: 30 } },
        BOX,
        { ...BOX, textSize: { x: 20, y: 0 } },
        { ...BOX, text: "box" },
        { ...BOX, letterSize: { x: 0, y: -3 } },
        { ...LABEL, textSize: { x: 400, y: 0 } },
        { ...LABEL, alignment: EAlignment.CENTER, position: { x: 320, y: 50 }, textSize: { x: 0, y: 300 } },
        { ...LABEL, alignment: EAlignment.RIGHT, position: { x: 500, y: 50 } },
        WORDS,
        { ...WORDS, shadow: 3 },
        { ...WORDS, outline: 2 },
      ]) {
        const textdraw = make(init);
        const layout = layOut([textdraw], { data: TEST_FONT_DATA });
        const bounds = getTextDrawBounds(textdraw, layout);
        const rect = getFrameRect(getResizeFrame(textdraw, layout)!);

        expect(rect.x).toBeCloseTo(bounds.x, 1);
        expect(rect.y).toBeCloseTo(bounds.y, 1);
        expect(rect.width).toBeCloseTo(bounds.width, 1);
        expect(rect.height).toBeCloseTo(bounds.height, 1);
      }
    });

    it("should be the box of a text that ends left of where it starts, which the game draws between the same two edges", () => {
      const frame = frameOf({ ...LABEL, position: { x: 400, y: 50 }, textSize: { x: 100, y: 0 } });

      // A pixel is a third of a unit there, and the 4 the game adds on each side lie inside the two edges.
      expect(frame?.mirrored).toEqual({ x: true, y: false });
      expect(getFrameRect(frame!)).toMatchObject({ x: 304, width: 892 });
    });

    it("should be as wide as the room of a text that wraps, so that its limit is seen", () => {
      const left = getFrameRect(frameOf({ ...WORDS, textSize: { x: 300, y: 0 } })!);
      const center = getFrameRect(frameOf({ ...WORDS, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 } })!);

      expect([left.x, left.x + left.width]).toEqual([300, 900]);
      expect([center.x, center.x + center.width]).toEqual([660, 1260]);
    });

    it("should be turned around with a TextDraw whose size is below zero", () => {
      expect(frameOf({ font: EFont.SPRITE, textSize: { x: -40, y: 30 } })?.mirrored).toEqual({ x: true, y: false });
      expect(frameOf({ ...BOX, textSize: { x: 20, y: 0 } })?.mirrored).toEqual({ x: true, y: false });
      expect(frameOf(BOX)?.mirrored).toEqual({ x: false, y: false });
    });
  });

  it("should be worked out afresh on another screen and with other widths, and only then", () => {
    const text = make(WORDS);
    const [large, small] = [{ width: 1920, height: 1080 }, { width: 640, height: 448 }].map(screen => layOut([text], { data: TEST_FONT_DATA, screen }));
    const frame = getResizeFrame(text, large!);

    expect(getResizeFrame(text, large!)).toBe(frame);
    expect(getResizeFrame(text, small!)?.rect.width).toBeCloseTo((frame?.rect.width ?? 0) / 3, 2);
    expect(getResizeFrame(text, layOut([text], { data: { ...TEST_FONT_DATA } }))).not.toBe(frame);
  });

  it("should tell what the rectangle is made of", () => {
    expect(frameOf({ font: EFont.PREVIEW, textSize: { x: 10, y: 10 } })?.form).toBe(EResizeForm.PICTURE);
    expect(frameOf(BOX)?.form).toBe(EResizeForm.BLANK);
    expect(frameOf({ ...BOX, alignment: EAlignment.RIGHT })?.form).toBe(EResizeForm.REACH);
    expect(frameOf({ ...WORDS, useBox: true })?.form).toBe(EResizeForm.ROOM);
    expect(frameOf(WORDS)?.form).toBe(EResizeForm.LETTERS);
  });
});

describe("the room of a text", () => {
  it("should be there once a limit is set that leaves the text some", () => {
    expect(hasRoom(make({ ...WORDS, textSize: { x: 200, y: 0 } }))).toBe(true);
    expect(hasRoom(make({ ...WORDS, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 } }))).toBe(true);
  });

  it("should not be there for the limit a TextDraw starts with, for one behind the text, and for text aligned to the right", () => {
    expect(hasRoom(make(WORDS))).toBe(false);
    expect(hasRoom(make({ ...WORDS, textSize: { x: 0, y: 0 } }))).toBe(false);
    expect(hasRoom(make({ ...WORDS, alignment: EAlignment.CENTER }))).toBe(false);
    expect(hasRoom(make({ ...WORDS, alignment: EAlignment.CENTER, textSize: { x: 200, y: 0 } }))).toBe(false);
    expect(hasRoom(make({ ...WORDS, alignment: EAlignment.RIGHT, textSize: { x: 300, y: 0 } }))).toBe(false);
  });
});
