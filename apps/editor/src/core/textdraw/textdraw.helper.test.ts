import { CANVAS_HEIGHT, CANVAS_WIDTH, createDocument, createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont, EScope, validateTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { worldToCanvasRect } from "../view/units.helper.ts";
import { getTextDrawBounds } from "./bounds.helper.ts";
import { getTextDrawKind } from "./kind.helper.ts";
import { createNewTextDraw, moveTextDraw } from "./textdraw.helper.ts";



const EMPTY = createDocument({ name: "Untitled" });
const MIDDLE = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };

// The layout of the empty document on a screen as large as the canvas, where a unit is a pixel.
const LAYOUT = layOut([], { screen: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT } });

describe("a TextDraw", () => {
  describe("moving", () => {
    it("should add the offset to its position", () => {
      const textdraw = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 } });

      expect(moveTextDraw(textdraw, { x: 5, y: -8 }).position).toEqual({ x: 15, y: 12 });
    });

    it("should keep what it moves to in the 32 bits the game holds a number in", () => {
      const textdraw = createTextDraw({ id: "a", name: "A", position: { x: 0.1, y: 0.2 }, textSize: { x: 0.1, y: 30 } });
      const moved = moveTextDraw(textdraw, { x: 0.2, y: 0.1 });

      expect(moved.position).toEqual({ x: Math.fround(Math.fround(0.1) + 0.2), y: Math.fround(Math.fround(0.2) + 0.1) });
      expect(moved.textSize.x).toBe(Math.fround(Math.fround(0.1) + 0.2));
      expect(Math.fround(moved.position.x)).toBe(moved.position.x);
    });

    it("should move the x of the text size of text aligned to the left or to the right along, which is a place on the canvas", () => {
      const left = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 }, textSize: { x: 110, y: 30 } });
      const right = { ...left, alignment: EAlignment.RIGHT };

      expect(moveTextDraw(left, { x: 5, y: -8 }).textSize).toEqual({ x: 115, y: 30 });
      expect(moveTextDraw(right, { x: -10, y: 4 }).textSize).toEqual({ x: 100, y: 30 });
    });

    it("should leave an x of the text size that is still the one the game starts with, which nobody set", () => {
      const text = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 } });

      expect(moveTextDraw(text, { x: 5, y: -8 }).textSize).toBe(text.textSize);
      expect(moveTextDraw({ ...text, alignment: EAlignment.RIGHT }, { x: 5, y: -8 }).textSize).toBe(text.textSize);
    });

    it("should leave the text size of centered text, of a sprite and of a model preview, which is a size", () => {
      const init = { id: "a", name: "A", position: { x: 10, y: 20 }, textSize: { x: 110, y: 30 } };

      expect(moveTextDraw(createTextDraw({ ...init, alignment: EAlignment.CENTER }), { x: 5, y: 5 }).textSize).toEqual({ x: 110, y: 30 });
      expect(moveTextDraw(createTextDraw({ ...init, font: EFont.SPRITE }), { x: 5, y: 5 }).textSize).toEqual({ x: 110, y: 30 });
      expect(moveTextDraw(createTextDraw({ ...init, font: EFont.PREVIEW }), { x: 5, y: 5 }).textSize).toEqual({ x: 110, y: 30 });
    });

    it("should keep a box as wide and as tall as it was", () => {
      const box = createTextDraw({ id: "a", name: "A", text: "_", useBox: true, position: { x: 10, y: 20 }, textSize: { x: 110, y: 30 } });
      const before = getTextDrawBounds(box, LAYOUT);
      const after = getTextDrawBounds(moveTextDraw(box, { x: 40, y: 15 }), LAYOUT);

      expect(after).toEqual({ ...before, x: before.x + 40, y: before.y + 15 });
    });

    it("should keep everything else, and leave the TextDraw it is given alone", () => {
      const textdraw = createTextDraw({ id: "a", name: "A", alignment: EAlignment.CENTER, position: { x: 10, y: 20 } });
      const moved = moveTextDraw(textdraw, { x: 5, y: 5 });

      expect({ ...moved, position: textdraw.position }).toEqual(textdraw);
      expect(textdraw.position).toEqual({ x: 10, y: 20 });
    });
  });

  describe("the one a document is given", () => {
    it("should be made for the server unless it is given another scope", () => {
      expect(createNewTextDraw(EMPTY, LAYOUT, "one", ETextDrawKind.TEXT, MIDDLE).scope).toBe(EScope.GLOBAL);
      expect(createNewTextDraw(EMPTY, LAYOUT, "one", ETextDrawKind.SPRITE, MIDDLE, EScope.PLAYER).scope).toBe(EScope.PLAYER);
    });

    it("should have the id it is given and the first free name", () => {
      const first = createNewTextDraw(EMPTY, LAYOUT, "one", ETextDrawKind.TEXT, MIDDLE);
      const second = createNewTextDraw(createDocument({ name: "Untitled", textdraws: [first] }), LAYOUT, "two", ETextDrawKind.BOX, MIDDLE);

      expect(first.id).toBe("one");
      expect(first.name).toBe("TextDraw1");
      expect(second.id).toBe("two");
      expect(second.name).toBe("TextDraw2");
    });

    it("should be of the kind asked for", () => {
      for (const kind of Object.values(ETextDrawKind)) {
        expect(getTextDrawKind(createNewTextDraw(EMPTY, LAYOUT, "one", kind, MIDDLE))).toBe(kind);
      }
    });

    it("should be nothing the game would refuse or distort, whatever the kind", () => {
      for (const kind of Object.values(ETextDrawKind)) {
        expect(validateTextDraw(createNewTextDraw(EMPTY, LAYOUT, "one", kind, MIDDLE))).toEqual([]);
      }
    });

    it("should be text with the values the game starts a TextDraw with, but for a word to show", () => {
      const { id, name, text, position, ...rest } = createNewTextDraw(EMPTY, LAYOUT, "one", ETextDrawKind.TEXT, MIDDLE);
      const { text: blank, position: origin, ...defaults } = DEFAULT_TEXTDRAW;

      expect(rest).toEqual(defaults);
      expect(text).toBe("TextDraw");
    });

    it("should be a box of one underscore with its box on, 120 units wide and 45 tall inside the 4 pixels the game adds on every side", () => {
      const box = createNewTextDraw(EMPTY, LAYOUT, "one", ETextDrawKind.BOX, MIDDLE);
      const bounds = getTextDrawBounds(box, LAYOUT);

      expect(box.text).toBe("_");
      expect(box.useBox).toBe(true);
      expect(bounds.width).toBe(120 + 8);
      expect(bounds.height).toBe(45 + 8);
    });

    it("should be a sprite that names a texture as library:texture, with a size and no tint", () => {
      const sprite = createNewTextDraw(EMPTY, LAYOUT, "one", ETextDrawKind.SPRITE, MIDDLE);

      expect(sprite.font).toBe(EFont.SPRITE);
      expect(sprite.text).toMatch(/^[a-z]+:[a-z]+$/);
      expect(sprite.textSize).toEqual({ x: 64, y: 64 });
      expect(sprite.color).toBe(0xFFFFFFFF);
    });

    it("should be a model preview in font 5, with a size and no tint", () => {
      const preview = createNewTextDraw(EMPTY, LAYOUT, "one", ETextDrawKind.PREVIEW, MIDDLE);

      expect(preview.font).toBe(EFont.PREVIEW);
      expect(preview.textSize).toEqual({ x: 64, y: 64 });
      expect(preview.color).toBe(0xFFFFFFFF);
    });

    it("should have its middle at the place asked for on any screen, to the half unit its position is rounded by", () => {
      for (const screen of [{ width: 1024, height: 768 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 3440, height: 1440 }]) {
        const layout = layOut([], { screen });

        for (const kind of Object.values(ETextDrawKind)) {
          const bounds = worldToCanvasRect(getTextDrawBounds(createNewTextDraw(EMPTY, layout, "one", kind, MIDDLE), layout), screen);

          expect(Math.abs(bounds.x + bounds.width / 2 - MIDDLE.x)).toBeLessThan(0.51);
          expect(Math.abs(bounds.y + bounds.height / 2 - MIDDLE.y)).toBeLessThan(0.51);
        }
      }
    });

    it("should have its middle at the place asked for, at a position in whole units, whatever the kind", () => {
      for (const kind of Object.values(ETextDrawKind)) {
        const textdraw = createNewTextDraw(EMPTY, LAYOUT, "one", kind, { x: 123.4, y: 301.7 });
        const bounds = getTextDrawBounds(textdraw, LAYOUT);

        expect(Number.isInteger(textdraw.position.x)).toBe(true);
        expect(Number.isInteger(textdraw.position.y)).toBe(true);
        expect(Math.abs(bounds.x + bounds.width / 2 - 123.4)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(bounds.y + bounds.height / 2 - 301.7)).toBeLessThanOrEqual(0.5);
      }
    });
  });
});
