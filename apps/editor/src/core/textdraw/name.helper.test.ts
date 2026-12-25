import { describe, expect, it } from "vitest";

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
});
