import { describe, expect, it } from "vitest";

import { STOCK_FONT_FINGERPRINTS } from "../../src/consts/stock.const.ts";



describe("the stock fingerprints", () => {
  it("should have one for each of the two tables", () => {
    expect(STOCK_FONT_FINGERPRINTS).toHaveLength(2);
  });

  it("should hold the sums the reference on the game's files gives for the stock tables", () => {
    expect(STOCK_FONT_FINGERPRINTS[0].sum).toBe(4479);
    expect(STOCK_FONT_FINGERPRINTS[1].sum).toBe(3906);
  });

  it("should hold the hashes the stock file gives, which no test can work out without its widths", () => {
    expect(STOCK_FONT_FINGERPRINTS[0].hash).toBe(0x7D9C6F6F);
    expect(STOCK_FONT_FINGERPRINTS[1].hash).toBe(0xCC16BC99);
  });

  it("should hold hashes that are unsigned 32-bit numbers", () => {
    for (const { hash } of STOCK_FONT_FINGERPRINTS) {
      expect(Number.isInteger(hash)).toBe(true);
      expect(hash).toBeGreaterThanOrEqual(0);
      expect(hash).toBeLessThanOrEqual(0xFFFFFFFF);
    }
  });

  it("should tell the two tables apart", () => {
    expect(STOCK_FONT_FINGERPRINTS[0]).not.toEqual(STOCK_FONT_FINGERPRINTS[1]);
  });
});
