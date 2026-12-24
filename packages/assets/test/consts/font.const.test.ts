import { describe, expect, it } from "vitest";

import { STOCK_FONT_SHEET_SIZE, STOCK_FONT_SHEETS } from "../../src/consts/font.const.ts";



describe("the font constants", () => {
  it("should list the sheets of the stock file in its order, font2 first", () => {
    expect(STOCK_FONT_SHEETS).toEqual(["font2", "font1"]);
  });

  it("should give a stock sheet 512 pixels on each side", () => {
    expect(STOCK_FONT_SHEET_SIZE).toBe(512);
  });
});
