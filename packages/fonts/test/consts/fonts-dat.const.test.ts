import { describe, expect, it } from "vitest";

import { SLOT_COUNT } from "../../src/consts/font-data.const.ts";
import { FONT_TABLE_COUNT, MAX_LINE_LENGTH, MAX_WIDTH, WIDTHS_PER_LINE } from "../../src/consts/fonts-dat.const.ts";



describe("the fonts.dat constants", () => {
  it("should read a line one byte short of the game's buffer of 512", () => {
    expect(MAX_LINE_LENGTH).toBe(511);
  });

  it("should fill the 208 slots with 26 lines of 8 widths", () => {
    expect(WIDTHS_PER_LINE).toBe(8);
    expect(SLOT_COUNT / WIDTHS_PER_LINE).toBe(26);
  });

  it("should count the two tables the game has", () => {
    expect(FONT_TABLE_COUNT).toBe(2);
  });

  it("should stop a width at the largest number a byte holds", () => {
    expect(MAX_WIDTH).toBe(255);
  });
});
