import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { IScreen } from "../../src/types/screen.type.ts";

import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getClickArea } from "../../src/helpers/click.helper.ts";



/**
 * @description
 * A screen the size of the canvas, where a unit is a pixel
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The screen the example of the reference is on
 */
const FULL_HD: IScreen = { width: 1920, height: 1080 };

/**
 * @description
 * Make a TextDraw from what differs from the defaults
 *
 * @param init - Whatever differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit>): ITextDraw {
  return createTextDraw({ id: "a", name: "a", text: "A", ...init });
}

describe("getClickArea", () => {
  describe("in the example of the reference", () => {
    it("should run text aligned to the left from its position to the first value of its text size", () => {
      expect(getClickArea(make({ position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } }), FULL_HD)).toEqual({ left: 300, top: 241, right: 600, bottom: 301 });
    });

    it("should center centered text on its position, as wide as the second value of its text size", () => {
      const textdraw = make({ position: { x: 320, y: 200 }, textSize: { x: 20, y: 100 }, alignment: EAlignment.CENTER });

      expect(getClickArea(textdraw, FULL_HD)).toEqual({ left: 810, top: 482, right: 1110, bottom: 542 });
    });

    it("should run text aligned to the right from as far left of its position as the first value lies right of it", () => {
      const textdraw = make({ position: { x: 500, y: 100 }, textSize: { x: 600, y: 20 }, alignment: EAlignment.RIGHT });

      expect(getClickArea(textdraw, FULL_HD)).toEqual({ left: 1200, top: 241, right: 1500, bottom: 301 });
    });

    it("should give a sprite its width and its height from its position", () => {
      const textdraw = make({ font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 50, y: 50 } });

      expect(getClickArea(textdraw, FULL_HD)).toEqual({ left: 300, top: 241, right: 450, bottom: 361 });
    });
  });

  describe("for text", () => {
    it("should drop the fraction of every edge", () => {
      const init = { position: { x: 100.5, y: 50.5 } };

      expect(getClickArea(make({ ...init, textSize: { x: 300.75, y: 20.75 } }), CANVAS)).toEqual({ left: 100, top: 50, right: 300, bottom: 71 });
      expect(getClickArea(make({ ...init, textSize: { x: 20.75, y: 60.5 }, alignment: EAlignment.CENTER }), CANVAS)).toEqual({ left: 70, top: 50, right: 130, bottom: 71 });
      expect(getClickArea(make({ ...init, textSize: { x: 150.25, y: 20.75 }, alignment: EAlignment.RIGHT }), CANVAS)).toEqual({ left: 50, top: 50, right: 100, bottom: 71 });
    });

    it("should count the right edge of centered text from its left edge, after the fraction of both was dropped", () => {
      const textdraw = make({ position: { x: 100, y: 50 }, textSize: { x: 20, y: 61 }, alignment: EAlignment.CENTER });

      expect(getClickArea(textdraw, CANVAS)).toEqual({ left: 69, top: 50, right: 130, bottom: 70 });
    });

    it("should scale the height across the screen, not down it", () => {
      const small = getClickArea(make({ position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } }), { width: 640, height: 480 });
      const large = getClickArea(make({ position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } }), FULL_HD);

      expect(small).toEqual({ left: 100, top: 107, right: 200, bottom: 127 });
      expect(large?.bottom).toBe(241 + 60);
    });

    it("should follow the client's own arithmetic, which can differ from the plain sum by a pixel", () => {
      const textdraw = make({ position: { x: 171.75, y: 100 }, textSize: { x: 21, y: 20 }, alignment: EAlignment.RIGHT });

      expect(getClickArea(textdraw, { width: 1024, height: 768 })).toEqual({ left: 516, top: 171, right: 274, bottom: 203 });
    });

    it("should reach far beyond the screen with the default text size", () => {
      expect(getClickArea(make({ position: { x: 0, y: 0 } }), FULL_HD)).toEqual({ left: 0, top: 0, right: 3840, bottom: 3840 });
    });

    it("should turn around for a text size of zero or less, which leaves nothing to click", () => {
      const left = make({ position: { x: 100, y: 100 }, textSize: { x: -200, y: -20 } });
      const center = make({ position: { x: 100, y: 100 }, textSize: { x: -20, y: -50 }, alignment: EAlignment.CENTER });

      expect(getClickArea(left, FULL_HD)).toEqual({ left: 300, top: 241, right: -600, bottom: 181 });
      expect(getClickArea(center, FULL_HD)).toEqual({ left: 375, top: 241, right: 225, bottom: 181 });
    });

    it("should turn around for text aligned to the right whose text size ends left of its position", () => {
      const textdraw = make({ position: { x: 100, y: 100 }, textSize: { x: 50, y: 20 }, alignment: EAlignment.RIGHT });

      expect(getClickArea(textdraw, FULL_HD)).toEqual({ left: 450, top: 241, right: 300, bottom: 301 });
    });

    it("should drop the fraction toward zero for an edge off the screen", () => {
      expect(getClickArea(make({ position: { x: -10.5, y: -5.5 }, textSize: { x: 20, y: 3 } }), CANVAS)).toEqual({ left: -10, top: -5, right: 20, bottom: -2 });
      expect(getClickArea(make({ position: { x: -0.5, y: -0.5 }, textSize: { x: 0.5, y: 0.25 } }), CANVAS)).toEqual({ left: 0, top: 0, right: 0, bottom: 0 });
    });

    it("should not follow the box, the letter size, the text or the font", () => {
      const plain = getClickArea(make({ position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } }), FULL_HD);
      const other = make({
        position: { x: 100, y: 100 },
        textSize: { x: 200, y: 20 },
        text: "A much longer text~n~on two lines",
        useBox: true,
        letterSize: { x: 2, y: 8 },
        font: EFont.PRICEDOWN,
        outline: 3,
        selectable: true,
      });

      expect(getClickArea(other, FULL_HD)).toEqual(plain);
    });

    it("should store an area for text that starts with an asterisk, which draws nothing", () => {
      expect(getClickArea(make({ text: "*A", position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } }), FULL_HD)).toEqual({ left: 300, top: 241, right: 600, bottom: 301 });
    });

    it("should store none for an empty text, which the client does not draw", () => {
      expect(getClickArea(make({ text: "" }), FULL_HD)).toBeNull();
    });

    it("should store one for a text the client puts a message in place of", () => {
      expect(getClickArea(make({ text: "~", position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } }), FULL_HD)).toEqual({ left: 300, top: 241, right: 600, bottom: 301 });
    });

    it("should store none for a text of 800 bytes or more, which the client does not create", () => {
      expect(getClickArea(make({ text: "a".repeat(799) }), FULL_HD)).not.toBeNull();
      expect(getClickArea(make({ text: "a".repeat(800) }), FULL_HD)).toBeNull();
    });
  });

  describe("for a sprite and a model preview", () => {
    it("should scale the width across the screen and the height down it", () => {
      const sprite = make({ font: EFont.SPRITE, text: "hud:radardisc", position: { x: 0, y: 0 }, textSize: { x: 100, y: 100 } });

      expect(getClickArea(sprite, { width: 640, height: 480 })).toEqual({ left: 0, top: 0, right: 100, bottom: 107 });
      expect(getClickArea(sprite, FULL_HD)).toEqual({ left: 0, top: 0, right: 300, bottom: 241 });
    });

    it("should give a model preview the area of a sprite", () => {
      const init = { position: { x: 33.3, y: 44.4 }, textSize: { x: 55.5, y: 66.6 } };
      const screen = { width: 1280, height: 720 };

      expect(getClickArea(make({ ...init, font: EFont.PREVIEW }), screen)).toEqual({ left: 66, top: 71, right: 177, bottom: 178 });
      expect(getClickArea(make({ ...init, font: EFont.SPRITE }), screen)).toEqual({ left: 66, top: 71, right: 177, bottom: 178 });
    });

    it("should count the right and bottom edges from the left and top ones without their fraction", () => {
      const sprite = make({ font: EFont.SPRITE, position: { x: 320.5, y: 224.25 }, textSize: { x: -64.5, y: -32.25 } });

      expect(getClickArea(sprite, { width: 1366, height: 768 })).toEqual({ left: 684, top: 384, right: 546, bottom: 328 });
    });

    it("should turn around for a width or a height below zero, which leaves nothing to click", () => {
      const init = { font: EFont.SPRITE, position: { x: 100, y: 100 } };

      expect(getClickArea(make({ ...init, textSize: { x: -50, y: 50 } }), FULL_HD)).toEqual({ left: 300, top: 241, right: 150, bottom: 361 });
      expect(getClickArea(make({ ...init, textSize: { x: 50, y: -50 } }), FULL_HD)).toEqual({ left: 300, top: 241, right: 450, bottom: 120 });
    });

    it("should have no size for a text size of zero", () => {
      const sprite = make({ font: EFont.SPRITE, position: { x: 10, y: 20 }, textSize: { x: 0, y: 0 } });

      expect(getClickArea(sprite, { width: 1280, height: 720 })).toEqual({ left: 20, top: 32, right: 20, bottom: 32 });
    });

    it("should cover the screen with the default text size", () => {
      const sprite = make({ font: EFont.SPRITE, position: { x: 10, y: 20 } });

      expect(getClickArea(sprite, FULL_HD)).toEqual({ left: 30, top: 48, right: 3870, bottom: 3133 });
    });

    it("should store an area whatever the text, a name the client loads no texture for included", () => {
      const init = { font: EFont.SPRITE, position: { x: 100, y: 100 }, textSize: { x: 50, y: 50 } };

      expect(getClickArea(make({ ...init, text: "" }), FULL_HD)).toEqual({ left: 300, top: 241, right: 450, bottom: 361 });
      expect(getClickArea(make({ ...init, text: "no colon" }), FULL_HD)).toEqual({ left: 300, top: 241, right: 450, bottom: 361 });
      expect(getClickArea(make({ ...init, font: EFont.PREVIEW, text: "" }), FULL_HD)).toEqual({ left: 300, top: 241, right: 450, bottom: 361 });
    });

    it("should store none for a text of 800 bytes or more, which the client does not create", () => {
      expect(getClickArea(make({ font: EFont.SPRITE, text: "a".repeat(800) }), FULL_HD)).toBeNull();
      expect(getClickArea(make({ font: EFont.PREVIEW, text: "a".repeat(800) }), FULL_HD)).toBeNull();
    });
  });

  describe("for a sprite and a model preview that hold no texture slot", () => {
    it("should store the area of text aligned to the left, with a height scaled across the screen", () => {
      const init = { text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } };

      expect(getClickArea(make({ ...init, font: EFont.SPRITE }), FULL_HD, false)).toEqual({ left: 300, top: 241, right: 600, bottom: 301 });
      expect(getClickArea(make({ ...init, font: EFont.PREVIEW }), FULL_HD, false)).toEqual({ left: 300, top: 241, right: 600, bottom: 301 });
    });

    it("should follow the alignment, which a sprite that holds a slot does not read", () => {
      const centered = make({ font: EFont.SPRITE, text: "hud:radardisc", position: { x: 320, y: 200 }, textSize: { x: 20, y: 100 }, alignment: EAlignment.CENTER });
      const right = make({ font: EFont.PREVIEW, position: { x: 500, y: 100 }, textSize: { x: 600, y: 20 }, alignment: EAlignment.RIGHT });

      expect(getClickArea(centered, FULL_HD, false)).toEqual({ left: 810, top: 482, right: 1110, bottom: 542 });
      expect(getClickArea(centered, FULL_HD, true)).toEqual({ left: 960, top: 482, right: 1020, bottom: 723 });
      expect(getClickArea(right, FULL_HD, false)).toEqual({ left: 1200, top: 241, right: 1500, bottom: 301 });
    });

    it("should store none for an empty text, which the client does not draw as text", () => {
      expect(getClickArea(make({ font: EFont.SPRITE, text: "" }), FULL_HD, false)).toBeNull();
      expect(getClickArea(make({ font: EFont.PREVIEW, text: "" }), FULL_HD, false)).toBeNull();
    });

    it("should store none for a text of 800 bytes or more, which the client does not create", () => {
      expect(getClickArea(make({ font: EFont.SPRITE, text: "a".repeat(800) }), FULL_HD, false)).toBeNull();
    });
  });

  describe("for text, which holds no texture slot and needs none", () => {
    it("should store the same area whatever it is told of a slot", () => {
      const textdraw = make({ position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 } });

      expect(getClickArea(textdraw, FULL_HD, false)).toEqual(getClickArea(textdraw, FULL_HD, true));
      expect(getClickArea(textdraw, FULL_HD, false)).toEqual({ left: 300, top: 241, right: 600, bottom: 301 });
    });
  });
});
