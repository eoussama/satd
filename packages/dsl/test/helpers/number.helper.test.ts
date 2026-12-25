import { toFloat32 } from "@satd/model";
import { describe, expect, it } from "vitest";

import { formatSheetNumber, toLocalNumber } from "../../src/helpers/number.helper.ts";



describe("formatSheetNumber", () => {
  it("should write a whole number as its digits", () => {
    expect(formatSheetNumber(2)).toBe("2");
    expect(formatSheetNumber(411)).toBe("411");
    expect(formatSheetNumber(-1)).toBe("-1");
  });

  it("should write a fraction with a point", () => {
    expect(formatSheetNumber(1.5)).toBe("1.5");
    expect(formatSheetNumber(-0.25)).toBe("-0.25");
    expect(formatSheetNumber(0.1)).toBe("0.1");
  });

  it("should write every zero without a sign", () => {
    expect(formatSheetNumber(0)).toBe("0");
    expect(formatSheetNumber(-0)).toBe("0");
  });

  it("should write a large number in full, where JavaScript writes an exponent", () => {
    expect(String(1e21)).toBe("1e+21");
    expect(formatSheetNumber(1e21)).toBe("1000000000000000000000");
    expect(formatSheetNumber(-1.5e22)).toBe("-15000000000000000000000");
    expect(formatSheetNumber(1.25e25)).toBe("12500000000000000000000000");
  });

  it("should write a small number in full, where JavaScript writes an exponent", () => {
    expect(String(1e-7)).toBe("1e-7");
    expect(formatSheetNumber(1e-7)).toBe("0.0000001");
    expect(formatSheetNumber(-1.5e-9)).toBe("-0.0000000015");
    expect(formatSheetNumber(5e-324)).toBe(`0.${"0".repeat(323)}5`);
  });

  it("should write the largest number there is in 309 digits", () => {
    expect(formatSheetNumber(Number.MAX_VALUE)).toBe(`17976931348623157${"0".repeat(292)}`);
  });

  it("should read back as the same number", () => {
    for (const value of [0, 1, -1, 0.1, 1 / 3, 123456789.123, 1e21, 1e-7, 5e-324, Number.MAX_VALUE, -Number.MAX_VALUE, 2 ** 53, 0.000001, 999999999999999900000]) {
      expect(Number(formatSheetNumber(value)), String(value)).toBe(value);
      expect(formatSheetNumber(value), String(value)).toMatch(/^-?\d+(?:\.\d+)?$/);
    }
  });

  it("should write a number that is not finite as what it is", () => {
    expect(formatSheetNumber(Number.NaN)).toBe("NaN");
    expect(formatSheetNumber(Number.POSITIVE_INFINITY)).toBe("Infinity");
    expect(formatSheetNumber(Number.NEGATIVE_INFINITY)).toBe("-Infinity");
  });
});

describe("toLocalNumber", () => {
  it("should write the float itself where nothing is added", () => {
    expect(toLocalNumber(0, toFloat32(210.3))).toBe("210.3");
    expect(toLocalNumber(0, toFloat32(0.48))).toBe("0.48");
    expect(toLocalNumber(0, 0)).toBe("0");
  });

  it("should write what is left once the offset is taken away", () => {
    expect(toLocalNumber(200, 212)).toBe("12");
    expect(toLocalNumber(200, 180)).toBe("-20");
    expect(toLocalNumber(200, 200)).toBe("0");
    expect(toLocalNumber(-30, 0)).toBe("30");
  });

  it("should write 9.8 under an offset of 200.5 for the float32 nearest to 210.3, as the reference says", () => {
    expect(toFloat32(210.3) - 200.5).not.toBe(9.8);
    expect(toLocalNumber(200.5, toFloat32(210.3))).toBe("9.8");
  });

  it("should give a number that lands on the float32 once the offset is added", () => {
    const offsets = [200, 200.5, 0.1, 239.7, 142.9, -30.25, 1e6, 1e-3];
    const targets = [0, 1, 26.3, 100, 210.3, 320, 447.99, -12.5, 0.48, 16777216];

    for (const offset of offsets) {
      for (const target of targets.map(toFloat32)) {
        const local = toLocalNumber(offset, target);

        expect(local, `${offset} ${target}`).not.toBeNull();
        expect(toFloat32(offset + Number(local)), `${offset} ${target}`).toBe(target);
      }
    }
  });

  it("should write the plain difference when the offset is whole", () => {
    expect(toLocalNumber(200, toFloat32(210.3))).toBe("10.3");
    expect(toLocalNumber(200, toFloat32(26.3))).toBe("-173.7");
    expect(toLocalNumber(200, toFloat32(0.48))).toBe("-199.52");
    expect(toLocalNumber(100, toFloat32(317.8))).toBe("217.8");
  });

  it("should write a number with no exponent", () => {
    expect(toLocalNumber(1e-7, toFloat32(2e-7))).toMatch(/^0\.0\d+$/);
  });

  it("should give nothing when no number added to the offset reaches the place", () => {
    expect(toLocalNumber(1e30, 5)).toBeNull();
  });

  it("should reach a place that is a million times nearer to zero than the offset, and not the one of the reference, which is a billion times nearer", () => {
    expect(toLocalNumber(320, toFloat32(0.0001))).toBe("-319.9999");
    expect(toLocalNumber(320, toFloat32(0.0000001))).toBeNull();
    expect(toLocalNumber(0.0000001, 320)).toBe("320");
  });
});
