import { CANVAS_HEIGHT, CANVAS_WIDTH, createDocument, createTextDraw, DEFAULT_TEXTDRAW, EFont, EScope, moveTextDraw, validateTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { worldToCanvasRect } from "../view/units.helper.ts";
import { getTextDrawBounds } from "./bounds.helper.ts";
import { getTextDrawKind } from "./kind.helper.ts";
import { createNewTextDraw } from "./textdraw.helper.ts";



const EMPTY = createDocument({ name: "Untitled" });
const MIDDLE = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };

// The layout of the empty document on a screen as large as the canvas, where a unit is a pixel.
const LAYOUT = layOut([], { screen: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT } });

describe("a TextDraw", () => {
  describe("moving", () => {
    it("should keep a box as wide and as tall as it was", () => {
      const box = createTextDraw({ id: "a", name: "A", text: "_", useBox: true, position: { x: 10, y: 20 }, textSize: { x: 110, y: 30 } });
      const before = getTextDrawBounds(box, LAYOUT);
      const after = getTextDrawBounds(moveTextDraw(box, { x: 40, y: 15 }), LAYOUT);

      expect(after).toEqual({ ...before, x: before.x + 40, y: before.y + 15 });
    });
  });

  describe("the one a document is given", () => {
    it("should be made for the server unless it is given another scope", () => {
      expect(createNewTextDraw(EMPTY, LAYOUT, ETextDrawKind.TEXT, MIDDLE).scope).toBe(EScope.GLOBAL);
      expect(createNewTextDraw(EMPTY, LAYOUT, ETextDrawKind.SPRITE, MIDDLE, EScope.PLAYER).scope).toBe(EScope.PLAYER);
    });

    it("should have the first free name and the id it gives", () => {
      const first = createNewTextDraw(EMPTY, LAYOUT, ETextDrawKind.TEXT, MIDDLE);
      const second = createNewTextDraw(createDocument({ name: "Untitled", textdraws: [first] }), LAYOUT, ETextDrawKind.BOX, MIDDLE);

      expect(first.id).toBe("TextDraw1");
      expect(first.name).toBe("TextDraw1");
      expect(second.id).toBe("TextDraw2");
      expect(second.name).toBe("TextDraw2");
    });

    it("should be of the kind asked for", () => {
      for (const kind of Object.values(ETextDrawKind)) {
        expect(getTextDrawKind(createNewTextDraw(EMPTY, LAYOUT, kind, MIDDLE))).toBe(kind);
      }
    });

    it("should be nothing the game would refuse or distort, whatever the kind", () => {
      for (const kind of Object.values(ETextDrawKind)) {
        expect(validateTextDraw(createNewTextDraw(EMPTY, LAYOUT, kind, MIDDLE))).toEqual([]);
      }
    });

    it("should be text with the values the game starts a TextDraw with, but for a word to show", () => {
      const { id, name, text, position, ...rest } = createNewTextDraw(EMPTY, LAYOUT, ETextDrawKind.TEXT, MIDDLE);
      const { text: blank, position: origin, ...defaults } = DEFAULT_TEXTDRAW;

      expect(rest).toEqual(defaults);
      expect(text).toBe("TextDraw");
    });

    it("should be a box of one underscore with its box on, 120 units wide and 45 tall inside the 4 pixels the game adds on every side", () => {
      const box = createNewTextDraw(EMPTY, LAYOUT, ETextDrawKind.BOX, MIDDLE);
      const bounds = getTextDrawBounds(box, LAYOUT);

      expect(box.text).toBe("_");
      expect(box.useBox).toBe(true);
      expect(bounds.width).toBe(120 + 8);
      expect(bounds.height).toBe(45 + 8);
    });

    it("should be a sprite that names a texture as library:texture, with a size and no tint", () => {
      const sprite = createNewTextDraw(EMPTY, LAYOUT, ETextDrawKind.SPRITE, MIDDLE);

      expect(sprite.font).toBe(EFont.SPRITE);
      expect(sprite.text).toMatch(/^[a-z]+:[a-z]+$/);
      expect(sprite.textSize).toEqual({ x: 64, y: 64 });
      expect(sprite.color).toBe(0xFFFFFFFF);
    });

    it("should be a model preview in font 5, with a size and no tint", () => {
      const preview = createNewTextDraw(EMPTY, LAYOUT, ETextDrawKind.PREVIEW, MIDDLE);

      expect(preview.font).toBe(EFont.PREVIEW);
      expect(preview.textSize).toEqual({ x: 64, y: 64 });
      expect(preview.color).toBe(0xFFFFFFFF);
    });

    it("should have its middle at the place asked for on any screen, to the half unit its position is rounded by", () => {
      for (const screen of [{ width: 1024, height: 768 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 3440, height: 1440 }]) {
        const layout = layOut([], { screen });

        for (const kind of Object.values(ETextDrawKind)) {
          const bounds = worldToCanvasRect(getTextDrawBounds(createNewTextDraw(EMPTY, layout, kind, MIDDLE), layout), screen);

          expect(Math.abs(bounds.x + bounds.width / 2 - MIDDLE.x)).toBeLessThan(0.51);
          expect(Math.abs(bounds.y + bounds.height / 2 - MIDDLE.y)).toBeLessThan(0.51);
        }
      }
    });

    it("should have its middle at the place asked for, at a position in whole units, whatever the kind", () => {
      for (const kind of Object.values(ETextDrawKind)) {
        const textdraw = createNewTextDraw(EMPTY, LAYOUT, kind, { x: 123.4, y: 301.7 });
        const bounds = getTextDrawBounds(textdraw, LAYOUT);

        expect(Number.isInteger(textdraw.position.x)).toBe(true);
        expect(Number.isInteger(textdraw.position.y)).toBe(true);
        expect(Math.abs(bounds.x + bounds.width / 2 - 123.4)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(bounds.y + bounds.height / 2 - 301.7)).toBeLessThanOrEqual(0.5);
      }
    });
  });
});
