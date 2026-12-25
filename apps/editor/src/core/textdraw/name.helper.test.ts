import { describe, expect, it, vi } from "vitest";

import { findFreeName } from "./name.helper.ts";



describe("a free name", () => {
  describe("for a new TextDraw", () => {
    it("should be TextDraw1 in a document without TextDraws", () => {
      expect(findFreeName(new Set())).toBe("TextDraw1");
    });

    it("should take the first number that no TextDraw has", () => {
      expect(findFreeName(new Set(["TextDraw1", "TextDraw2"]))).toBe("TextDraw3");
      expect(findFreeName(new Set(["TextDraw1", "TextDraw3"]))).toBe("TextDraw2");
      expect(findFreeName(new Set(["TextDraw2", "Speedo"]))).toBe("TextDraw1");
    });
  });

  describe("for a copy", () => {
    it("should take the number after the one the name ends in", () => {
      expect(findFreeName(new Set(["TextDraw1"]), "TextDraw1")).toBe("TextDraw2");
      expect(findFreeName(new Set(["Line09"]), "Line09")).toBe("Line10");
    });

    it("should take 2 after a name that ends in no number", () => {
      expect(findFreeName(new Set(["Speedo"]), "Speedo")).toBe("Speedo2");
    });

    it("should go on to the first number that no TextDraw has", () => {
      expect(findFreeName(new Set(["Speedo", "Speedo2", "Speedo3"]), "Speedo")).toBe("Speedo4");
      expect(findFreeName(new Set(["TextDraw1", "TextDraw2", "TextDraw4"]), "TextDraw1")).toBe("TextDraw3");
    });

    it("should not go back to a number below the one the name ends in", () => {
      expect(findFreeName(new Set(["TextDraw5"]), "TextDraw5")).toBe("TextDraw6");
    });

    it("should call a copy of a name that is only a number after the stem of new TextDraws", () => {
      expect(findFreeName(new Set(["7"]), "7")).toBe("TextDraw8");
    });

    it("should count only the last nine digits of a name that ends in more", () => {
      expect(findFreeName(new Set(), "A1234567890")).toBe("A1234567891");
    });
  });

  describe("for many copies made at once", () => {
    it("should find the names it finds one search at a time, when the searches share what they found", () => {
      const likes = ["Line1", "Line2", "Speedo", "Line1", "Line4", "Speedo", "Line2", "Fuel9"];
      const alone = new Set(["Line1", "Line2", "Line4", "Line5", "Speedo", "Speedo2", "Fuel9"]);
      const shared = new Set(alone);
      const skips = new Map<string, number>();

      for (const like of likes) {
        const name = findFreeName(alone, like);

        expect(findFreeName(shared, like, skips)).toBe(name);

        alone.add(name);
        shared.add(name);
      }

      expect([...shared].slice(-likes.length)).toEqual(["Line3", "Line6", "Speedo3", "Line7", "Line8", "Speedo4", "Line9", "Fuel10"]);
    });

    it("should not walk again the numbers an earlier search found taken", () => {
      const taken = new Set(Array.from({ length: 1000 }, (_, index) => `TextDraw${index + 1}`));
      const has = vi.spyOn(taken, "has");
      const skips = new Map<string, number>();

      for (let number = 1; number <= 1000; number += 1) {
        taken.add(findFreeName(taken, `TextDraw${number}`, skips));
      }

      expect(taken.has("TextDraw2000")).toBe(true);
      expect(taken.size).toBe(2000);
      expect(has.mock.calls.length).toBeLessThan(10_000);
    });
  });
});
