import { CANVAS_HEIGHT, CANVAS_WIDTH, createDocument, createTextDraw, DEFAULT_TEXTDRAW } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getTextDrawBounds } from "./bounds.helper.ts";
import { createNewTextDraw, moveTextDraw } from "./textdraw.helper.ts";



describe("a TextDraw", () => {
  describe("moving", () => {
    it("should add the offset to its position", () => {
      const textdraw = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 } });

      expect(moveTextDraw(textdraw, { x: 5, y: -8 }).position).toEqual({ x: 15, y: 12 });
    });

    it("should keep everything else, and leave the TextDraw it is given alone", () => {
      const textdraw = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 } });
      const moved = moveTextDraw(textdraw, { x: 5, y: 5 });

      expect({ ...moved, position: textdraw.position }).toEqual(textdraw);
      expect(textdraw.position).toEqual({ x: 10, y: 20 });
    });
  });

  describe("the one a document is given", () => {
    it("should have the id it is given and the first free name", () => {
      const empty = createDocument({ name: "Untitled" });
      const first = createNewTextDraw(empty, "one");
      const second = createNewTextDraw(createDocument({ name: "Untitled", textdraws: [first] }), "two");

      expect(first.id).toBe("one");
      expect(first.name).toBe("TextDraw1");
      expect(second.id).toBe("two");
      expect(second.name).toBe("TextDraw2");
    });

    it("should be text with the values the game starts a TextDraw with", () => {
      const { id, name, text, position, ...rest } = createNewTextDraw(createDocument({ name: "Untitled" }), "one");
      const { text: blank, position: origin, ...defaults } = DEFAULT_TEXTDRAW;

      expect(rest).toEqual(defaults);
      expect(text).toBe("TextDraw");
    });

    it("should be in the middle of the screen, at a position in whole units", () => {
      const textdraw = createNewTextDraw(createDocument({ name: "Untitled" }), "one");
      const bounds = getTextDrawBounds(textdraw);

      expect(Number.isInteger(textdraw.position.x)).toBe(true);
      expect(Number.isInteger(textdraw.position.y)).toBe(true);
      expect(Math.abs(bounds.x + bounds.width / 2 - CANVAS_WIDTH / 2)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(bounds.y + bounds.height / 2 - CANVAS_HEIGHT / 2)).toBeLessThanOrEqual(0.5);
    });
  });
});
