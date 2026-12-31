import type { ITextDraw } from "@satd/model";

import type { IScreenLayout } from "../types/layout.type.ts";

import { ELayoutKind, layoutTextDraw, toTextPosition } from "@satd/layout";
import { createTextDraw, EAlignment, EFont, MAX_TEXTURES } from "@satd/model";
import { getPixelSpan } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { getLayoutBounds, getTextDrawBounds, toPaintedRect, toRect } from "./bounds.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const UNIT = { x: 1920 / 640, y: 1080 / 448 };

/**
 * @description
 * Lay TextDraws out on the screen of the tests
 *
 * @param textdraws - The TextDraws
 * @param hidden - The ids of the ones that are hidden, none unless given
 * @returns Their layout
 */
function layOut(textdraws: ReadonlyArray<ITextDraw>, hidden: ReadonlyArray<string> = []): IScreenLayout {
  return createLayouter().layout(textdraws, new Set(hidden), TEST_FONT_DATA, SCREEN);
}

describe("the bounds of a TextDraw", () => {
  describe("toRect", () => {
    it("should tell a rectangle from its top left corner", () => {
      expect(toRect({ left: 10, top: 20, right: 110, bottom: 70 })).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });

    it("should tell a rectangle that is turned around the right way around", () => {
      expect(toRect({ left: 110, top: 70, right: 10, bottom: 20 })).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });
  });

  describe("toPaintedRect", () => {
    it("should be the pixels whose corner the rectangle holds, from its near edges up to its far ones", () => {
      expect(toPaintedRect({ x: 10.25, y: 20, width: 5, height: 5 })).toEqual({ x: 11, y: 20, width: 5, height: 5 });
      expect(toPaintedRect({ x: 10.25, y: -4.5, width: 5.75, height: 3 })).toEqual({ x: 11, y: -4, width: 5, height: 3 });
    });

    it("should have no width for a rectangle that lies between two pixels", () => {
      expect(toPaintedRect({ x: 10.25, y: 20, width: 0.5, height: 5 })).toEqual({ x: 11, y: 20, width: 0, height: 5 });
    });

    it("should be the pixels the reference for the game's fills, wherever a TextDraw lies", () => {
      for (let step = 0; step < 400; step++) {
        const sprite = createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text: "hud:radardisc", position: { x: step * 1.37, y: step * 0.91 }, textSize: { x: 3 + step * 0.13, y: 40 - step * 0.07 } });
        const bounds = getTextDrawBounds(sprite, layOut([sprite]));
        const painted = toPaintedRect(bounds);
        const rectangle = layoutTextDraw(sprite, TEST_FONT_DATA, SCREEN)?.bounds;
        const across = getPixelSpan(rectangle!.left, rectangle!.right, Number.MAX_SAFE_INTEGER);
        const down = getPixelSpan(rectangle!.top, rectangle!.bottom, Number.MAX_SAFE_INTEGER);

        expect(painted).toEqual({ x: across.start, y: down.start, width: across.end - across.start, height: down.end - down.start });
      }
    });
  });

  describe("of a sprite or a model preview", () => {
    it("should be the rectangle its position and its text size give it, in the pixels of the screen", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
        const picture = createTextDraw({ id: "a", name: "A", font, text: "hud:radardisc", position: { x: 100, y: 50 }, textSize: { x: 64, y: 32 } });
        const bounds = getTextDrawBounds(picture, layOut([picture]));

        expect(bounds.x).toBeCloseTo(100 * UNIT.x, 3);
        expect(bounds.y).toBeCloseTo(50 * UNIT.y, 3);
        expect(bounds.width).toBeCloseTo(64 * UNIT.x, 3);
        expect(bounds.height).toBeCloseTo(32 * UNIT.y, 3);
      }
    });

    it("should be told from its near side when its text size turns it around", () => {
      const sprite = createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 50 }, textSize: { x: -64, y: -32 } });
      const bounds = getTextDrawBounds(sprite, layOut([sprite]));

      expect(bounds.x).toBeCloseTo(36 * UNIT.x, 3);
      expect(bounds.y).toBeCloseTo(18 * UNIT.y, 3);
      expect(bounds.width).toBeCloseTo(64 * UNIT.x, 3);
      expect(bounds.height).toBeCloseTo(32 * UNIT.y, 3);
    });

    it("should end where the white disc of the game does, and not where its picture does, whatever its name is written in", () => {
      for (const text of ["LD_BEAT:chit", "ld_beat:CHIT"]) {
        const disc = createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text, position: { x: 100, y: 50 }, textSize: { x: 60, y: 30 } });

        for (const bounds of [getTextDrawBounds(disc, layOut([disc])), getLayoutBounds(disc, null, SCREEN)]) {
          expect(bounds.x).toBeCloseTo(110 * UNIT.x, 3);
          expect(bounds.y).toBeCloseTo(55 * UNIT.y, 3);
          expect(bounds.width).toBeCloseTo(40 * UNIT.x, 3);
          expect(bounds.height).toBeCloseTo(20 * UNIT.y, 3);
        }
      }
    });

    it("should leave nothing out of a picture that is no disc, nor of a text that says the name of one", () => {
      const init = { id: "a", name: "A", position: { x: 100, y: 50 }, textSize: { x: 60, y: 30 } };
      const other = createTextDraw({ ...init, font: EFont.SPRITE, text: "LD_BEAT:up" });
      const text = createTextDraw({ ...init, text: "LD_BEAT:chit", textSize: { x: 600, y: 0 }, shadow: 0 });
      const model = createTextDraw({ ...init, font: EFont.PREVIEW, text: "LD_BEAT:chit" });

      expect(getTextDrawBounds(other, layOut([other])).width).toBeCloseTo(60 * UNIT.x, 3);
      expect(getTextDrawBounds(model, layOut([model])).width).toBeCloseTo(60 * UNIT.x, 3);
      expect(getTextDrawBounds(text, layOut([text])).x).toBeCloseTo(100 * UNIT.x, 3);
    });

    it("should keep its rectangle when the client creates nothing for it", () => {
      const sprite = createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text: `hud:${"x".repeat(900)}`, position: { x: 10, y: 10 }, textSize: { x: 20, y: 20 } });
      const layout = layOut([sprite]);

      expect(layout.layouts.get("a")).toBeNull();
      expect(getTextDrawBounds(sprite, layout).width).toBeCloseTo(20 * UNIT.x, 3);
    });

    it("should keep its rectangle when the game draws it as text for want of a texture slot, and that text shows nothing", () => {
      const sprites = Array.from({ length: MAX_TEXTURES + 1 }, (_, index) => createTextDraw({ id: `s${index}`, name: `s${index}`, font: EFont.SPRITE, text: "hud:radardisc", position: { x: 10, y: 10 }, textSize: { x: 20, y: 20 } }));
      const layout = layOut(sprites);
      const last = sprites[MAX_TEXTURES] as ITextDraw;

      expect(layout.layouts.get(last.id)?.kind).toBe(ELayoutKind.TEXT);
      expect(getTextDrawBounds(last, layout)).toEqual(getTextDrawBounds(sprites[0] as ITextDraw, layout));
    });
  });

  describe("of text", () => {
    it("should hold every letter of it with its outline, and end where the last letter does, not where its cell does", () => {
      const text = createTextDraw({ id: "a", name: "A", text: "Hello world", position: { x: 100, y: 50 }, letterSize: { x: 0.5, y: 2 }, outline: 1 });
      const laid = layoutTextDraw(text, TEST_FONT_DATA, SCREEN);
      const bounds = getTextDrawBounds(text, layOut([text]));
      const pen = laid?.kind === ELayoutKind.TEXT ? laid.prints.at(-1)?.glyphs.at(-1)?.rectangle.left ?? 0 : 0;

      // The outline is a unit wide on either side. The letter d is glyph 68 of its table.
      expect(bounds.x).toBeCloseTo(99 * UNIT.x, 2);
      expect(bounds.x + bounds.width).toBeCloseTo(pen + (TEST_FONT_DATA.tables[1].widths[68] ?? 0) * 0.5 * UNIT.x + UNIT.x, 2);
      expect(bounds.x + bounds.width).toBeLessThan(laid?.bounds?.right ?? 0);
      expect(bounds.y).toBe(laid?.bounds?.top);
      expect(bounds.y + bounds.height).toBeCloseTo(laid?.bounds?.bottom ?? 0, 6);
    });

    it("should lie with its middle at the position of a centered text, where the middle of what is seen is", () => {
      const text = createTextDraw({ id: "a", name: "A", text: "Centered", position: { x: 320, y: 50 }, textSize: { x: 0, y: 600 }, alignment: EAlignment.CENTER, shadow: 0 });
      const bounds = getTextDrawBounds(text, layOut([text]));

      expect(bounds.x + bounds.width / 2).toBeCloseTo(960, 2);
    });

    it("should end at the position of a text aligned to the right", () => {
      const text = createTextDraw({ id: "a", name: "A", text: "Right", position: { x: 600, y: 50 }, alignment: EAlignment.RIGHT, shadow: 0 });
      const bounds = getTextDrawBounds(text, layOut([text]));

      expect(bounds.x + bounds.width).toBeCloseTo(1800, 2);
    });

    it("should be as wide as the widths in force make its letters", () => {
      const narrow = createTextDraw({ id: "a", name: "A", text: "iiiiiiii", shadow: 0 });
      const wide = createTextDraw({ id: "b", name: "B", text: "WWWWWWWW", shadow: 0 });
      const layout = layOut([narrow, wide]);

      expect(getTextDrawBounds(narrow, layout).width).not.toBe(getTextDrawBounds(wide, layout).width);
    });

    it("should grow by a line where the game breaks the text at its text size", () => {
      const one = createTextDraw({ id: "a", name: "A", text: "One two three four five six", textSize: { x: 640, y: 480 } });
      const wrapped = createTextDraw({ id: "b", name: "B", text: "One two three four five six", textSize: { x: 40, y: 480 } });
      const layout = layOut([one, wrapped]);

      expect(getTextDrawBounds(wrapped, layout).height).toBeGreaterThan(getTextDrawBounds(one, layout).height);
    });

    it("should hold its box, with the pixels the game adds on every side", () => {
      const box = createTextDraw({ id: "a", name: "A", text: "_", useBox: true, position: { x: 100, y: 50 }, textSize: { x: 200, y: 0 }, alignment: EAlignment.LEFT });
      const bounds = getTextDrawBounds(box, layOut([box]));

      expect(bounds.x).toBeCloseTo(100 * UNIT.x - 4, 3);
      expect(bounds.x + bounds.width).toBeCloseTo(200 * UNIT.x + 4, 3);
    });

    it("should be the box alone where the letters have no width, however far down they would reach", () => {
      const box = createTextDraw({ id: "a", name: "A", text: "box", useBox: true, position: { x: 100, y: 50 }, letterSize: { x: 0, y: 12 }, textSize: { x: 200, y: 0 } });
      const { y, height } = getTextDrawBounds(box, layOut([box]));

      expect(y).toBeCloseTo(50 * UNIT.y - 4, 2);
      expect(height).toBeCloseTo(12 * 9 * UNIT.y + 8, 2);
    });

    it("should be a point where the pen would start, for a text the game draws nothing of", () => {
      const empty = createTextDraw({ id: "a", name: "A", text: "", position: { x: 100, y: 50 } });
      const pen = toTextPosition(empty.position, SCREEN);

      expect(getTextDrawBounds(empty, layOut([empty]))).toEqual({ x: pen.x, y: pen.y, width: 0, height: 0 });
    });

    it("should be a point for a text the client creates nothing for", () => {
      const long = createTextDraw({ id: "a", name: "A", text: "x".repeat(900), position: { x: 100, y: 50 } });
      const pen = toTextPosition(long.position, SCREEN);

      expect(getLayoutBounds(long, null, SCREEN)).toEqual({ x: pen.x, y: pen.y, width: 0, height: 0 });
      expect(getTextDrawBounds(long, layOut([long]))).toEqual({ x: pen.x, y: pen.y, width: 0, height: 0 });
    });
  });

  describe("of a TextDraw the layout does not show", () => {
    it("should be where a hidden TextDraw would be", () => {
      const text = createTextDraw({ id: "a", name: "A", text: "Hello", position: { x: 100, y: 50 } });

      expect(getTextDrawBounds(text, layOut([text], ["a"]))).toEqual(getTextDrawBounds(text, layOut([text])));
    });

    it("should lay out by itself a TextDraw that is not in the document yet", () => {
      const text = createTextDraw({ id: "new", name: "New", text: "Hello", position: { x: 100, y: 50 } });

      expect(getTextDrawBounds(text, layOut([]))).toEqual(getTextDrawBounds(text, layOut([text])));
    });

    it("should be the same without the spaces at the end of its text, in the document and out of it", () => {
      const text = createTextDraw({ id: "a", name: "A", text: "Hello", position: { x: 100, y: 50 }, useBox: true });
      const spaced = { ...text, text: "Hello  " };

      expect(getTextDrawBounds(spaced, layOut([spaced]))).toEqual(getTextDrawBounds(text, layOut([text])));
      expect(getTextDrawBounds(spaced, layOut([]))).toEqual(getTextDrawBounds(text, layOut([text])));
    });
  });
});
