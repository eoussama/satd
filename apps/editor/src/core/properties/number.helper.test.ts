import { describe, expect, it } from "vitest";

import { clampNumber, formatNumber, getStepScale, holdNumber, parseNumber, stepNumber } from "./number.helper.ts";



const NO_KEYS = { shiftKey: false, altKey: false };

describe("a number in a field", () => {
  describe("written", () => {
    it("should have no decimals when it is whole", () => {
      expect(formatNumber(320)).toBe("320");
      expect(formatNumber(-12)).toBe("-12");
      expect(formatNumber(0)).toBe("0");
    });

    it("should have the decimals it has, and no zeros after them", () => {
      expect(formatNumber(0.48)).toBe("0.48");
      expect(formatNumber(1.5)).toBe("1.5");
      expect(formatNumber(101.25)).toBe("101.25");
    });

    it("should have four decimals at most", () => {
      expect(formatNumber(0.123456)).toBe("0.1235");
      expect(formatNumber(0.47999998927116394)).toBe("0.48");
    });

    it("should write minus zero as zero", () => {
      expect(formatNumber(-0)).toBe("0");
      expect(formatNumber(-0.00001)).toBe("0");
    });

    it("should write what is not finite as it is", () => {
      expect(formatNumber(Infinity)).toBe("Infinity");
      expect(formatNumber(Number.NaN)).toBe("NaN");
    });
  });

  describe("read", () => {
    it("should read whole numbers and decimals, with or without a sign", () => {
      expect(parseNumber("320")).toBe(320);
      expect(parseNumber("-12.5")).toBe(-12.5);
      expect(parseNumber("+4")).toBe(4);
    });

    it("should read a number that starts or ends with its point", () => {
      expect(parseNumber(".5")).toBe(0.5);
      expect(parseNumber("5.")).toBe(5);
      expect(parseNumber("-.25")).toBe(-0.25);
    });

    it("should take a comma for the decimal point", () => {
      expect(parseNumber("1,5")).toBe(1.5);
    });

    it("should ignore the spaces around it", () => {
      expect(parseNumber("  42 ")).toBe(42);
      expect(parseNumber("\u00A00,5\u202F")).toBe(0.5);
    });

    it("should read a number as other keyboards and pages write it: with a minus sign, full width digits, or a space between its thousands", () => {
      expect(parseNumber("\u221212,5")).toBe(-12.5);
      expect(parseNumber("\uFF13\uFF12\uFF10")).toBe(320);
      expect(parseNumber("\u0663\u0662\u0660")).toBe(320);
      expect(parseNumber("1\u202F920")).toBe(1920);
      expect(parseNumber("1 2")).toBeNull();
    });

    it("should be nothing for what is not a number", () => {
      expect(parseNumber("")).toBeNull();
      expect(parseNumber("abc")).toBeNull();
      expect(parseNumber("1.2.3")).toBeNull();
      expect(parseNumber("1e5")).toBeNull();
      expect(parseNumber("0x10")).toBeNull();
      expect(parseNumber("-")).toBeNull();
      expect(parseNumber(".")).toBeNull();
      expect(parseNumber("Infinity")).toBeNull();
      expect(parseNumber("12 px")).toBeNull();
    });
  });

  describe("brought within its limits", () => {
    it("should stay as it is with no limit", () => {
      expect(clampNumber(-1234.5, {})).toBe(-1234.5);
    });

    it("should stop at the least and at the most", () => {
      expect(clampNumber(-200, { min: -128, max: 127 })).toBe(-128);
      expect(clampNumber(200, { min: -128, max: 127 })).toBe(127);
      expect(clampNumber(5, { min: -128, max: 127 })).toBe(5);
    });

    it("should be rounded where only whole numbers are kept", () => {
      expect(clampNumber(2.6, { integer: true })).toBe(3);
      expect(clampNumber(2.4, { integer: true })).toBe(2);
      expect(clampNumber(127.6, { integer: true, max: 127 })).toBe(127);
    });
  });

  describe("held", () => {
    it("should keep a number that is not whole in the 32 bits the game holds it in", () => {
      expect(holdNumber(0.48)).toBe(Math.fround(0.48));
      expect(holdNumber(0.48)).not.toBe(0.48);
      expect(holdNumber(1.123456789)).toBe(Math.fround(1.123456789));
    });

    it("should leave a number that fits in 32 bits as it is", () => {
      expect(holdNumber(320)).toBe(320);
      expect(holdNumber(0.5)).toBe(0.5);
      expect(holdNumber(-0.25)).toBe(-0.25);
    });

    it("should leave a whole number alone, however large", () => {
      expect(holdNumber(16777217, { integer: true })).toBe(16777217);
      expect(holdNumber(16777217)).toBe(16777216);
    });
  });

  describe("stepped", () => {
    it("should take a step as it is with no key held", () => {
      expect(getStepScale(NO_KEYS)).toBe(1);
    });

    it("should take a step ten times larger with Shift, and ten times finer with Alt", () => {
      expect(getStepScale({ shiftKey: true, altKey: false })).toBe(10);
      expect(getStepScale({ shiftKey: false, altKey: true })).toBe(0.1);
    });

    it("should take the larger step when both are held", () => {
      expect(getStepScale({ shiftKey: true, altKey: true })).toBe(10);
    });

    it("should take no step finer than one for a number that only holds whole values", () => {
      expect(getStepScale({ shiftKey: false, altKey: true }, { integer: true })).toBe(1);
      expect(getStepScale({ shiftKey: true, altKey: false }, { integer: true })).toBe(10);
    });

    it("should add the step, and take it away", () => {
      expect(stepNumber(320, 1)).toBe(321);
      expect(stepNumber(320, -10)).toBe(310);
    });

    it("should come out tidy, without the noise floats leave", () => {
      expect(formatNumber(stepNumber(0.1, 0.2))).toBe("0.3");
      expect(formatNumber(stepNumber(0.48, 0.01))).toBe("0.49");
      expect(formatNumber(stepNumber(stepNumber(stepNumber(1.1, 0.1), 0.1), 0.1))).toBe("1.4");
      expect(formatNumber(stepNumber(0.3, -0.1))).toBe("0.2");
    });

    it("should step a number the game keeps in 32 bits from the decimal it reads as", () => {
      expect(stepNumber(Math.fround(0.48), 0.02)).toBe(0.5);
      expect(stepNumber(Math.fround(0.1), 0.2)).toBe(Math.fround(0.3));
      expect(stepNumber(Math.fround(1.3), -0.1)).toBe(Math.fround(1.2));
    });

    it("should come out as the game holds it: in 32 bits, or whole", () => {
      expect(stepNumber(0.48, 0.01)).toBe(Math.fround(0.49));
      expect(stepNumber(0.48, 0.01)).not.toBe(0.49);
      expect(stepNumber(16777216, 1, { integer: true })).toBe(16777217);
    });

    it("should stop at the limits", () => {
      expect(stepNumber(127, 1, { min: -128, max: 127, integer: true })).toBe(127);
      expect(stepNumber(-120, -10, { min: -128, max: 127, integer: true })).toBe(-128);
    });
  });
});
