import { describe, expect, it } from "vitest";
import { fromLetters, toLetters } from "../../src/helpers/letters.helper.ts";



describe("toLetters", () => {
  it("should write bytes with nothing that means something in a link, and have them back", () => {
    for (const length of [0, 1, 2, 3, 255, 8192, 20_000]) {
      const bytes = Uint8Array.from({ length }, (_, index) => (index * 167 + 251) % 256);
      const letters = toLetters(bytes);

      expect(letters).toMatch(/^[\w-]*$/);
      expect(fromLetters(letters)).toEqual(bytes);
    }
  });
});

describe("fromLetters", () => {
  it("should throw for what no bytes were written as", () => {
    expect(() => fromLetters("a")).toThrow();
    expect(() => fromLetters("ab!c")).toThrow();
  });
});
