import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getTextDrawBounds } from "./bounds.helper.ts";



describe("the bounds of a TextDraw", () => {
  describe("of text", () => {
    it("should start at the position of text aligned to the left", () => {
      const bounds = getTextDrawBounds(createTextDraw({ id: "a", name: "A", text: "Hello", position: { x: 100, y: 50 } }));

      expect(bounds.x).toBe(100);
      expect(bounds.y).toBe(50);
    });

    it("should be as wide as its letters at the font's fixed width, scaled by the letter size", () => {
      const text = { id: "a", name: "A", text: "Hello", letterSize: { x: 0.5, y: 1 } };

      expect(getTextDrawBounds(createTextDraw({ ...text, font: EFont.SUBTITLES })).width).toBe(5 * 20 * 0.5);
      expect(getTextDrawBounds(createTextDraw({ ...text, font: EFont.PRICEDOWN })).width).toBe(5 * 20 * 0.5);
      expect(getTextDrawBounds(createTextDraw({ ...text, font: EFont.GOTHIC })).width).toBe(5 * 27 * 0.5);
      expect(getTextDrawBounds(createTextDraw({ ...text, font: EFont.MENU })).width).toBe(5 * 27 * 0.5);
    });

    it("should be one letter tall for one line, scaled by the letter size", () => {
      const bounds = getTextDrawBounds(createTextDraw({ id: "a", name: "A", text: "Hello", letterSize: { x: 0.5, y: 2 } }));

      expect(bounds.height).toBe(10 * 2);
    });

    it("should grow by one pitch for each line after the first, and be as wide as its longest line", () => {
      const bounds = getTextDrawBounds(createTextDraw({ id: "a", name: "A", text: "Hi~n~Hello~n~Hey", letterSize: { x: 1, y: 1 } }));

      expect(bounds.width).toBe(5 * 20);
      expect(bounds.height).toBe(2 * 9 + 10);
    });

    it("should give no room to a token", () => {
      const plain = getTextDrawBounds(createTextDraw({ id: "a", name: "A", text: "Hello" }));
      const colored = getTextDrawBounds(createTextDraw({ id: "a", name: "A", text: "~r~Hel~w~lo~k~~PED_SPRINT~" }));

      expect(colored).toEqual(plain);
    });

    it("should be centered on the position of centered text", () => {
      const bounds = getTextDrawBounds(createTextDraw({
        id: "a",
        name: "A",
        text: "Hello",
        alignment: EAlignment.CENTER,
        letterSize: { x: 1, y: 1 },
        position: { x: 320, y: 10 },
      }));

      expect(bounds).toEqual({ x: 270, y: 10, width: 100, height: 10 });
    });

    it("should end at the position of text aligned to the right", () => {
      const bounds = getTextDrawBounds(createTextDraw({
        id: "a",
        name: "A",
        text: "Hello",
        alignment: EAlignment.RIGHT,
        letterSize: { x: 1, y: 1 },
        position: { x: 320, y: 10 },
      }));

      expect(bounds).toEqual({ x: 220, y: 10, width: 100, height: 10 });
    });

    it("should have no width for a text without letters, and still the height of a line", () => {
      const bounds = getTextDrawBounds(createTextDraw({ id: "a", name: "A", text: "", letterSize: { x: 1, y: 1 } }));

      expect(bounds.width).toBe(0);
      expect(bounds.height).toBe(10);
    });

    it("should not have a size below zero for a letter size below zero", () => {
      const bounds = getTextDrawBounds(createTextDraw({ id: "a", name: "A", text: "Hello", letterSize: { x: -1, y: -1 } }));

      expect(bounds.width).toBe(100);
      expect(bounds.height).toBe(10);
    });
  });

  describe("of text with its box on", () => {
    const base = { id: "a", name: "A", text: "_", useBox: true, letterSize: { x: 0, y: 2 }, position: { x: 100, y: 50 } };

    it("should be the box alone for a text of blanks: from its x to the x of its text size, as tall as its lines", () => {
      const bounds = getTextDrawBounds(createTextDraw({ ...base, textSize: { x: 260, y: 0 } }));

      expect(bounds).toEqual({ x: 100, y: 50, width: 160, height: 9 * 2 });
    });

    it("should be as wide as the y of the text size around its x for centered text", () => {
      const bounds = getTextDrawBounds(createTextDraw({ ...base, alignment: EAlignment.CENTER, textSize: { x: 0, y: 80 } }));

      expect(bounds).toEqual({ x: 60, y: 50, width: 80, height: 18 });
    });

    it("should run from the left of the screen to its x for text aligned to the right", () => {
      const bounds = getTextDrawBounds(createTextDraw({ ...base, alignment: EAlignment.RIGHT, textSize: { x: 0, y: 0 } }));

      expect(bounds).toEqual({ x: 0, y: 50, width: 100, height: 18 });
    });

    it("should grow by one pitch for each line of the text", () => {
      const bounds = getTextDrawBounds(createTextDraw({ ...base, text: "_~n~_~n~_", textSize: { x: 260, y: 0 } }));

      expect(bounds.height).toBe(3 * 9 * 2);
    });

    it("should lie between the same two edges when its text size ends before its x", () => {
      const bounds = getTextDrawBounds(createTextDraw({ ...base, textSize: { x: 40, y: 0 } }));

      expect(bounds).toEqual({ x: 40, y: 50, width: 60, height: 18 });
    });

    it("should hold the letters and the box of a text that has letters", () => {
      const bounds = getTextDrawBounds(createTextDraw({
        ...base,
        text: "Hello",
        letterSize: { x: 1, y: 2 },
        textSize: { x: 140, y: 0 },
      }));

      expect(bounds).toEqual({ x: 100, y: 50, width: 100, height: 10 * 2 });
    });

    it("should leave the box out while it is off", () => {
      const bounds = getTextDrawBounds(createTextDraw({ ...base, useBox: false, letterSize: { x: 1, y: 2 }, textSize: { x: 260, y: 0 } }));

      expect(bounds).toEqual({ x: 100, y: 50, width: 20, height: 20 });
    });
  });

  describe("of a sprite or a model preview", () => {
    it("should start at the position and be as large as the text size", () => {
      const init = { id: "a", name: "A", text: "hud:radar_bank", position: { x: 20, y: 30 }, textSize: { x: 64, y: 48 } };

      expect(getTextDrawBounds(createTextDraw({ ...init, font: EFont.SPRITE }))).toEqual({ x: 20, y: 30, width: 64, height: 48 });
      expect(getTextDrawBounds(createTextDraw({ ...init, font: EFont.PREVIEW }))).toEqual({ x: 20, y: 30, width: 64, height: 48 });
    });

    it("should not look at the alignment, which a sprite does not read", () => {
      const bounds = getTextDrawBounds(createTextDraw({
        id: "a",
        name: "A",
        font: EFont.SPRITE,
        alignment: EAlignment.CENTER,
        position: { x: 20, y: 30 },
        textSize: { x: 64, y: 48 },
      }));

      expect(bounds.x).toBe(20);
    });
  });
});
