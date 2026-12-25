import { describe, expect, it } from "vitest";

import { NAMED_COLORS, TEXT_COLORS } from "../../src/consts/color-name.const.ts";



describe("the colors with a name", () => {
  it("should each be opaque, and have a name of its own", () => {
    expect(NAMED_COLORS.every(({ color }) => (color & 0xFF) === 0xFF)).toBe(true);
    expect(new Set(NAMED_COLORS.map(({ name }) => name)).size).toBe(NAMED_COLORS.length);
    expect(NAMED_COLORS.find(({ name }) => name === "Black")?.color).toBe(0x000000FF);
  });
});

describe("the colors of a text", () => {
  it("should each be the token of a color, with any number of tokens behind it that make it lighter", () => {
    expect(TEXT_COLORS.filter(({ tokens }) => !/^~[rgbpywl]~(?:~h~){0,5}$/.test(tokens))).toEqual([]);
  });

  it("should each have a name and tokens no other has", () => {
    expect(new Set(TEXT_COLORS.map(({ name }) => name)).size).toBe(TEXT_COLORS.length);
    expect(new Set(TEXT_COLORS.map(({ tokens }) => tokens)).size).toBe(TEXT_COLORS.length);
  });

  it("should name the seven tokens of a color by themselves", () => {
    expect(TEXT_COLORS.filter(({ tokens }) => tokens.length === 3).map(({ name }) => name)).toEqual(["red", "green", "blue", "purple", "yellow", "white", "black"]);
  });
});
