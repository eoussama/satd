import { describe, expect, it } from "vitest";

import { cellToFloat, floatToCell, parseCellLiteral, toCell } from "../../src/helpers/cell.helper.ts";



describe("toCell", () => {
  it("should keep a whole number that fits in 32 bits", () => {
    expect(toCell(0)).toBe(0);
    expect(toCell(255)).toBe(255);
    expect(toCell(-1)).toBe(-1);
    expect(toCell(2147483647)).toBe(2147483647);
    expect(toCell(-2147483648)).toBe(-2147483648);
  });

  it("should drop a fraction, toward zero", () => {
    expect(toCell(1.9)).toBe(1);
    expect(toCell(-1.9)).toBe(-1);
  });

  it("should wrap what does not fit", () => {
    expect(toCell(0xFFFFFFFF)).toBe(-1);
    expect(toCell(0x80000000)).toBe(-2147483648);
    expect(toCell(4294967296)).toBe(0);
  });

  it("should take what is not finite for 0", () => {
    expect(toCell(Number.NaN)).toBe(0);
    expect(toCell(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("floatToCell", () => {
  it("should give the bits of a float32", () => {
    expect(floatToCell(0)).toBe(0);
    expect(floatToCell(1)).toBe(0x3F800000);
    expect(floatToCell(50)).toBe(0x42480000);
    expect(floatToCell(-50)).toBe(0xC2480000 | 0);
    expect(floatToCell(320)).toBe(0x43A00000);
  });

  it("should bring a double to a float32 first", () => {
    expect(floatToCell(0.48)).toBe(floatToCell(Math.fround(0.48)));
    expect(floatToCell(0.48)).toBe(0x3EF5C28F);
  });
});

describe("cellToFloat", () => {
  it("should give the float32 the bits make", () => {
    expect(cellToFloat(0x3F800000)).toBe(1);
    expect(cellToFloat(0x42480000)).toBe(50);
    expect(cellToFloat(0xC2480000)).toBe(-50);
  });

  it("should read a whole number as a float next to zero, not as the same number", () => {
    expect(cellToFloat(320)).toBe(Math.fround(4.484155085839415e-43));
    expect(cellToFloat(320)).not.toBe(320);
    expect(cellToFloat(0)).toBe(0);
  });

  it("should give back the float a cell was made from", () => {
    for (const value of [0, 1, -1, 0.48, 317.8, 1280, -5.5, 1e-10, 3.4e38]) {
      expect(cellToFloat(floatToCell(value))).toBe(Math.fround(value));
    }
  });
});

describe("parseCellLiteral", () => {
  it("should read a decimal number", () => {
    expect(parseCellLiteral("0")).toBe(0);
    expect(parseCellLiteral("255")).toBe(255);
    expect(parseCellLiteral("007")).toBe(7);
    expect(parseCellLiteral("2147483647")).toBe(2147483647);
  });

  it("should read a hexadecimal number in either case, as a signed cell", () => {
    expect(parseCellLiteral("0xFF")).toBe(255);
    expect(parseCellLiteral("0xff0000ff")).toBe(-16776961);
    expect(parseCellLiteral("0xFFFFFFFF")).toBe(-1);
    expect(parseCellLiteral("0x80000000")).toBe(-2147483648);
    expect(parseCellLiteral("0x000000FF")).toBe(255);
  });

  it("should read a binary number", () => {
    expect(parseCellLiteral("0b101")).toBe(5);
    expect(parseCellLiteral("0b0")).toBe(0);
    expect(parseCellLiteral(`0b${"1".repeat(32)}`)).toBe(-1);
  });

  it("should skip underscores between digits", () => {
    expect(parseCellLiteral("1_000")).toBe(1000);
    expect(parseCellLiteral("0xFF_00_00_FF")).toBe(-16776961);
    expect(parseCellLiteral("0b1111_0000")).toBe(240);
  });

  it("should read a prefix with no digit after it as 0, as the compiler does", () => {
    expect(parseCellLiteral("0x")).toBe(0);
    expect(parseCellLiteral("0b")).toBe(0);
  });

  it("should wrap a number too large for a cell", () => {
    expect(parseCellLiteral("4294967295")).toBe(-1);
    expect(parseCellLiteral("4294967296")).toBe(0);
    expect(parseCellLiteral("0x1FFFFFFFF")).toBe(-1);
  });

  it("should refuse what the compiler does not take for a whole number", () => {
    expect(parseCellLiteral("")).toBeNull();
    expect(parseCellLiteral("-1")).toBeNull();
    expect(parseCellLiteral("+1")).toBeNull();
    expect(parseCellLiteral("1.0")).toBeNull();
    expect(parseCellLiteral("0XFF")).toBeNull();
    expect(parseCellLiteral("0B1")).toBeNull();
    expect(parseCellLiteral("0b102")).toBeNull();
    expect(parseCellLiteral("0xFG")).toBeNull();
    expect(parseCellLiteral("_1")).toBeNull();
    expect(parseCellLiteral("12px")).toBeNull();
    expect(parseCellLiteral(" 1")).toBeNull();
  });
});
