import { describe, expect, it } from "vitest";

import { findColorName, formatSheetColor, isSheetColor, parseSheetColor } from "../../src/helpers/color.helper.ts";



describe("isSheetColor", () => {
  it("should take the whole numbers from 0 to 0xFFFFFFFF", () => {
    expect(isSheetColor(0)).toBe(true);
    expect(isSheetColor(0xFFFFFFFF)).toBe(true);
    expect(isSheetColor(0xE1E1E1FF)).toBe(true);
  });

  it("should refuse what is negative, too large, not whole or not finite", () => {
    expect(isSheetColor(-1)).toBe(false);
    expect(isSheetColor(0x100000000)).toBe(false);
    expect(isSheetColor(1.5)).toBe(false);
    expect(isSheetColor(Number.NaN)).toBe(false);
    expect(isSheetColor(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe("parseSheetColor", () => {
  it("should read eight digits after a hash as red, green, blue and alpha", () => {
    expect(parseSheetColor("#F2C14E80")).toBe(0xF2C14E80);
    expect(parseSheetColor("#00000000")).toBe(0);
    expect(parseSheetColor("#FFFFFFFF")).toBe(0xFFFFFFFF);
  });

  it("should give six digits an alpha of FF", () => {
    expect(parseSheetColor("#F2C14E")).toBe(0xF2C14EFF);
    expect(parseSheetColor("#000000")).toBe(0x000000FF);
  });

  it("should double each of three digits, and give them an alpha of FF", () => {
    expect(parseSheetColor("#F80")).toBe(0xFF8800FF);
    expect(parseSheetColor("#fff")).toBe(0xFFFFFFFF);
  });

  it("should double each of four digits", () => {
    expect(parseSheetColor("#F80C")).toBe(0xFF8800CC);
    expect(parseSheetColor("#0000")).toBe(0);
  });

  it("should read digits in either case", () => {
    expect(parseSheetColor("#f2c14e")).toBe(0xF2C14EFF);
    expect(parseSheetColor("#aBcDeF12")).toBe(0xABCDEF12);
    expect(parseSheetColor("0xabcdef12")).toBe(0xABCDEF12);
  });

  it("should read eight digits after 0x, as Pawn writes a color", () => {
    expect(parseSheetColor("0x000000B4")).toBe(0x000000B4);
    expect(parseSheetColor("0xFFFFFFFF")).toBe(0xFFFFFFFF);
  });

  it("should refuse a color after 0x that has not all eight digits", () => {
    expect(parseSheetColor("0xFF0000")).toBeNull();
    expect(parseSheetColor("0xFFF")).toBeNull();
    expect(parseSheetColor("0x")).toBeNull();
    expect(parseSheetColor("0x123456789")).toBeNull();
  });

  it("should refuse a capital X, which Pawn does not read", () => {
    expect(parseSheetColor("0X000000B4")).toBeNull();
  });

  it("should refuse any other count of digits after a hash", () => {
    for (const text of ["#", "#1", "#12", "#12345", "#1234567", "#123456789"]) {
      expect(parseSheetColor(text), text).toBeNull();
    }
  });

  it("should refuse what is not hexadecimal, and what is no color at all", () => {
    expect(parseSheetColor("#ggg")).toBeNull();
    expect(parseSheetColor("#12345g")).toBeNull();
    expect(parseSheetColor("red")).toBeNull();
    expect(parseSheetColor("")).toBeNull();
    expect(parseSheetColor(" #fff")).toBeNull();
    expect(parseSheetColor("255")).toBeNull();
  });
});

describe("formatSheetColor", () => {
  it("should write a hash and eight digits in upper case", () => {
    expect(formatSheetColor(0xF2C14EFF)).toBe("#F2C14EFF");
    expect(formatSheetColor(0xFFFFFFFF)).toBe("#FFFFFFFF");
  });

  it("should fill a small color with zeros in front", () => {
    expect(formatSheetColor(0)).toBe("#00000000");
    expect(formatSheetColor(0xFF)).toBe("#000000FF");
  });

  it("should read back as the same color", () => {
    for (const color of [0, 1, 0xFF, 0x80808080, 0xE1E1E1FF, 0xFFFFFFFF, 0x12345678]) {
      expect(parseSheetColor(formatSheetColor(color))).toBe(color);
    }
  });
});

describe("findColorName", () => {
  it("should find the color of a name", () => {
    expect(findColorName("white")).toBe(0xFFFFFFFF);
    expect(findColorName("transparent")).toBe(0);
  });

  it("should find nothing for a name that is no color", () => {
    expect(findColorName("redd")).toBeNull();
    expect(findColorName("")).toBeNull();
  });

  it("should not take a capital for its small letter", () => {
    expect(findColorName("White")).toBeNull();
  });

  it("should find nothing for what every object has", () => {
    expect(findColorName("constructor")).toBeNull();
    expect(findColorName("toString")).toBeNull();
    expect(findColorName("__proto__")).toBeNull();
  });
});
