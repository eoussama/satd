import { EAlignment, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ESheetPropertyKind } from "../../src/enums/property-kind.enum.ts";
import { formatSheetValue } from "../../src/helpers/format.helper.ts";



describe("formatSheetValue", () => {
  it("should write a float as the shortest decimal that reads back as the same float32", () => {
    expect(formatSheetValue(ESheetPropertyKind.FLOAT, Math.fround(0.48))).toBe("0.48");
    expect(formatSheetValue(ESheetPropertyKind.FLOAT, 0.48)).toBe("0.48");
    expect(formatSheetValue(ESheetPropertyKind.FLOAT, 320)).toBe("320");
    expect(formatSheetValue(ESheetPropertyKind.FLOAT, -16.5)).toBe("-16.5");
    expect(formatSheetValue(ESheetPropertyKind.FLOAT, 1e-7)).toBe("0.0000001");
  });

  it("should write a number as it is, in full", () => {
    expect(formatSheetValue(ESheetPropertyKind.NUMBER, 2)).toBe("2");
    expect(formatSheetValue(ESheetPropertyKind.NUMBER, 0.48)).toBe("0.48");
    expect(formatSheetValue(ESheetPropertyKind.NUMBER, 1e21)).toBe("1000000000000000000000");
    expect(formatSheetValue(ESheetPropertyKind.NUMBER, -0)).toBe("0");
  });

  it("should write a color as a hash and eight digits", () => {
    expect(formatSheetValue(ESheetPropertyKind.COLOR, 0xE1E1E1FF)).toBe("#E1E1E1FF");
    expect(formatSheetValue(ESheetPropertyKind.COLOR, 0)).toBe("#00000000");
  });

  it("should write a text between double quotes", () => {
    expect(formatSheetValue(ESheetPropertyKind.TEXT, "say \"hi\"")).toBe(String.raw`"say \"hi\""`);
    expect(formatSheetValue(ESheetPropertyKind.TEXT, "")).toBe("\"\"");
  });

  it("should write a switch as true or false", () => {
    expect(formatSheetValue(ESheetPropertyKind.SWITCH, true)).toBe("true");
    expect(formatSheetValue(ESheetPropertyKind.SWITCH, false)).toBe("false");
  });

  it("should write a scope and an alignment as their word", () => {
    expect(formatSheetValue(ESheetPropertyKind.SCOPE, EScope.GLOBAL)).toBe("global");
    expect(formatSheetValue(ESheetPropertyKind.SCOPE, EScope.PLAYER)).toBe("player");
    expect(formatSheetValue(ESheetPropertyKind.ALIGNMENT, EAlignment.LEFT)).toBe("left");
    expect(formatSheetValue(ESheetPropertyKind.ALIGNMENT, EAlignment.CENTER)).toBe("center");
    expect(formatSheetValue(ESheetPropertyKind.ALIGNMENT, EAlignment.RIGHT)).toBe("right");
  });

  it("should write a font as its digit", () => {
    expect(formatSheetValue(ESheetPropertyKind.FONT, 0)).toBe("0");
    expect(formatSheetValue(ESheetPropertyKind.FONT, 5)).toBe("5");
  });

  it("should write what a sheet cannot hold as the number it is", () => {
    expect(formatSheetValue(ESheetPropertyKind.COLOR, 1.5)).toBe("1.5");
    expect(formatSheetValue(ESheetPropertyKind.COLOR, -1)).toBe("-1");
    expect(formatSheetValue(ESheetPropertyKind.COLOR, 0x100000000)).toBe("4294967296");
    expect(formatSheetValue(ESheetPropertyKind.ALIGNMENT, 0)).toBe("0");
    expect(formatSheetValue(ESheetPropertyKind.SCOPE, 7)).toBe("7");
    expect(formatSheetValue(ESheetPropertyKind.FONT, 9)).toBe("9");
    expect(formatSheetValue(ESheetPropertyKind.FLOAT, Number.NaN)).toBe("NaN");
    expect(formatSheetValue(ESheetPropertyKind.NUMBER, Number.POSITIVE_INFINITY)).toBe("Infinity");
  });
});
