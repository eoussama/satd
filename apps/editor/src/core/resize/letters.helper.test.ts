import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { countLines, getCopyMargin, layoutLetters, measureLetters } from "./letters.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const TEXT = { id: "a", name: "A", text: "Hello big world", position: { x: 100, y: 50 }, letterSize: { x: 0.5, y: 2 }, shadow: 0 };

describe("the lines of a text, counted", () => {
  it("should be those the game breaks it into, and none for what is no text", () => {
    expect(countLines(createTextDraw(TEXT), TEST_FONT_DATA, SCREEN)).toBe(1);
    expect(countLines(createTextDraw({ ...TEXT, textSize: { x: 150, y: 0 } }), TEST_FONT_DATA, SCREEN)).toBe(3);
    expect(countLines(createTextDraw({ ...TEXT, font: EFont.SPRITE }), TEST_FONT_DATA, SCREEN)).toBe(0);
  });

  it("should be there while the text ends in a space, and one for a text with nothing but spaces", () => {
    expect(countLines(createTextDraw({ ...TEXT, text: "Hello big world " }), TEST_FONT_DATA, SCREEN)).toBe(1);
    expect(countLines(createTextDraw({ ...TEXT, text: "  " }), TEST_FONT_DATA, SCREEN)).toBe(1);
    expect(measureLetters(createTextDraw({ ...TEXT, text: "Hello big world  " }), TEST_FONT_DATA, SCREEN)).toEqual(measureLetters(createTextDraw(TEXT), TEST_FONT_DATA, SCREEN));
  });
});

describe("the letters of a text, measured", () => {
  it("should start from where the text is anchored: at its start, around it or at its end, by its alignment", () => {
    const left = measureLetters(createTextDraw(TEXT), TEST_FONT_DATA, SCREEN);
    const center = measureLetters(createTextDraw({ ...TEXT, alignment: EAlignment.CENTER }), TEST_FONT_DATA, SCREEN);
    const right = measureLetters(createTextDraw({ ...TEXT, position: { x: 500, y: 50 }, alignment: EAlignment.RIGHT }), TEST_FONT_DATA, SCREEN);

    expect(left?.rect.x).toBeCloseTo(0, 2);
    expect(center?.rect.x).toBeCloseTo(-(left?.rect.width ?? 0) / 2, 2);
    expect(right?.rect.x).toBeCloseTo(-(left?.rect.width ?? 0), 2);
    expect(left?.rect.y).toBeCloseTo(0, 2);
  });

  it("should grow with the letter size and with nothing else", () => {
    const small = measureLetters(createTextDraw(TEXT), TEST_FONT_DATA, SCREEN);
    const large = measureLetters(createTextDraw({ ...TEXT, letterSize: { x: 1, y: 6 }, shadow: 9 }), TEST_FONT_DATA, SCREEN);

    expect(large?.rect.width).toBeCloseTo((small?.rect.width ?? 0) * 2, 1);
    expect(large?.rect.height).toBeCloseTo((small?.rect.height ?? 0) * 3, 1);
  });

  it("should leave the outline out, but for the room it gives each letter", () => {
    const outlined = createTextDraw({ ...TEXT, text: "Hi", outline: 2 });
    const plain = createTextDraw({ ...TEXT, text: "Hi" });

    // The pen moves by two more texels after the first letter, at a scale of 1.5 pixels.
    expect(measureLetters(outlined, TEST_FONT_DATA, SCREEN)?.rect.width).toBeCloseTo((measureLetters(plain, TEST_FONT_DATA, SCREEN)?.rect.width ?? 0) + 3, 2);
  });

  it("should measure a text whole wherever it stands, also where the game drops letters that start off the screen", () => {
    const whole = measureLetters(createTextDraw(TEXT), TEST_FONT_DATA, SCREEN);

    for (const position of [{ x: -40, y: 50 }, { x: 600, y: 50 }, { x: 100, y: -5 }]) {
      const cut = measureLetters(createTextDraw({ ...TEXT, position }), TEST_FONT_DATA, SCREEN);

      expect(cut?.rect.width).toBeCloseTo(whole?.rect.width ?? 0, 1);
      expect(cut?.rect.height).toBeCloseTo(whole?.rect.height ?? 0, 1);
    }
  });

  it("should break the lines of a text that is off the screen where they break there", () => {
    const wrapped = measureLetters(createTextDraw({ ...TEXT, textSize: { x: 150, y: 0 } }), TEST_FONT_DATA, SCREEN);
    const away = measureLetters(createTextDraw({ ...TEXT, position: { x: -40, y: 50 }, textSize: { x: 10, y: 0 } }), TEST_FONT_DATA, SCREEN);

    expect(away?.rect.height).toBeCloseTo(wrapped?.rect.height ?? 0, 1);
  });

  it("should tell a text that has a button", () => {
    expect(measureLetters(createTextDraw({ ...TEXT, text: "Press ~u~" }), TEST_FONT_DATA, SCREEN)?.hasButtons).toBe(true);
    expect(measureLetters(createTextDraw(TEXT), TEST_FONT_DATA, SCREEN)?.hasButtons).toBe(false);
  });

  it("should be nothing for a text the game draws no letter of, and for what is no text", () => {
    expect(measureLetters(createTextDraw({ ...TEXT, text: "_" }), TEST_FONT_DATA, SCREEN)).toBeNull();
    expect(measureLetters(createTextDraw({ ...TEXT, text: "" }), TEST_FONT_DATA, SCREEN)).toBeNull();
    expect(layoutLetters(createTextDraw({ ...TEXT, font: EFont.SPRITE, text: "hud:radardisc" }), TEST_FONT_DATA, SCREEN)).toBeNull();
  });
});

describe("how far the copies of a text reach past its letters", () => {
  it("should be to the right and down for a shadow, and to the left and up for one below zero", () => {
    const { x, y } = { x: 3, y: 1080 / 448 };

    expect(getCopyMargin(createTextDraw({ ...TEXT, shadow: 2 }), TEST_FONT_DATA, SCREEN)).toEqual({ left: 0, top: 0, right: 2 * x, bottom: Math.fround(y) * 2 });
    expect(getCopyMargin(createTextDraw({ ...TEXT, shadow: -1 }), TEST_FONT_DATA, SCREEN)).toEqual({ left: x, top: Math.fround(y), right: 0, bottom: 0 });
  });

  it("should be on every side for an outline, which the game draws in place of a shadow", () => {
    expect(getCopyMargin(createTextDraw({ ...TEXT, shadow: 5, outline: -1 }), TEST_FONT_DATA, SCREEN)).toEqual({ left: 3, top: Math.fround(1080 / 448), right: 3, bottom: Math.fround(1080 / 448) });
  });
});
