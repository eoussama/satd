import { describe, expect, it } from "vitest";

import { roundPointToStep, roundToStep, tidy } from "../../src/helpers/step.helper.ts";



describe("tidy", () => {
  it("should drop the noise floats leave in a sum or a product", () => {
    expect(tidy(0.1 + 0.2)).toBe(0.3);
    expect(tidy(3 * 0.3)).toBe(0.9);
    expect(tidy(-0.1 - 0.2)).toBe(-0.3);
    expect(tidy(100.3 - 20.1)).toBe(80.2);
  });

  it("should leave a number without noise as it is", () => {
    for (const value of [0, 1, -1, 0.5, 123.456, -447.999, 1e-7, 123456789012345, 1e21]) {
      expect(tidy(value)).toBe(value);
    }
  });

  it("should keep fifteen significant digits of a number that has more", () => {
    expect(tidy(1 / 3)).toBe(0.333333333333333);
    expect(tidy(2 / 3)).toBe(0.666666666666667);
  });

  it("should make a negative zero a zero", () => {
    expect(tidy(-0)).toBe(0);
  });

  it("should leave what is not a finite number as it is", () => {
    expect(tidy(Number.NaN)).toBeNaN();
    expect(tidy(Infinity)).toBe(Infinity);
    expect(tidy(-Infinity)).toBe(-Infinity);
  });
});

describe("roundToStep", () => {
  it("should round to the nearest multiple of the step", () => {
    expect(roundToStep(10.2, 0.5)).toBe(10);
    expect(roundToStep(10.3, 0.5)).toBe(10.5);
    expect(roundToStep(447.9, 1)).toBe(448);
    expect(roundToStep(13, 5)).toBe(15);
    expect(roundToStep(-13, 5)).toBe(-15);
  });

  it("should leave a multiple of the step as it is", () => {
    expect(roundToStep(320, 0.5)).toBe(320);
    expect(roundToStep(-12.5, 0.5)).toBe(-12.5);
    expect(roundToStep(0, 0.25)).toBe(0);
  });

  it("should send a number halfway between two multiples to the greater one", () => {
    expect(roundToStep(0.25, 0.5)).toBe(0.5);
    expect(roundToStep(-0.25, 0.5)).toBe(0);
    expect(roundToStep(2.5, 1)).toBe(3);
    expect(roundToStep(-2.5, 1)).toBe(-2);
  });

  it("should take a number for halfway when only the noise of floats says otherwise", () => {
    expect(roundToStep(0.15, 0.1)).toBe(0.2);
    expect(roundToStep(1.005, 0.01)).toBe(1.01);
  });

  it("should give tidy numbers for a step floats cannot hold exactly", () => {
    expect(roundToStep(0.29, 0.1)).toBe(0.3);
    expect(roundToStep(0.71, 0.1)).toBe(0.7);
    expect(roundToStep(0.88, 0.3)).toBe(0.9);
    expect(roundToStep(123.4567, 0.01)).toBe(123.46);
  });

  it("should never give a negative zero", () => {
    expect(roundToStep(-0.2, 1)).toBe(0);
    expect(roundToStep(-0, 0.5)).toBe(0);
  });

  it("should round nothing with a step that is not a positive finite number", () => {
    for (const step of [0, -0.5, Number.NaN, Infinity, -Infinity]) {
      expect(roundToStep(10.37, step)).toBe(10.37);
    }
  });
});

describe("roundPointToStep", () => {
  it("should round both axes to the step", () => {
    expect(roundPointToStep({ x: 10.26, y: -3.74 }, 0.5)).toEqual({ x: 10.5, y: -3.5 });
  });

  it("should round nothing with a step that is not a positive finite number", () => {
    expect(roundPointToStep({ x: 10.26, y: -3.74 }, 0)).toEqual({ x: 10.26, y: -3.74 });
  });

  it("should give a position of its own", () => {
    const point = { x: 1, y: 2 };

    expect(roundPointToStep(point, 1)).toEqual(point);
    expect(roundPointToStep(point, 1)).not.toBe(point);
  });
});
