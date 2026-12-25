import { describe, expect, it } from "vitest";

import { EDirection } from "../../src/enums/direction.enum.ts";
import { nudge, roundPointToStep, roundToStep, tidy } from "../../src/helpers/step.helper.ts";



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

  it("should keep a sum to the digits the largest of its terms holds", () => {
    expect(tidy(100.3 - 100)).toBe(0.299999999999997);
    expect(tidy(100.3 - 100, 100.3, 100)).toBe(0.3);
    expect(tidy(-99.9 + 100, -99.9, 100)).toBe(0.1);
    expect(tidy(0.1 + 0.2, 0.1, 0.2)).toBe(0.3);
    expect(tidy(640.25 + 0.5, 640.25, 0.5)).toBe(640.75);
  });

  it("should take for nothing a sum too small for its terms to hold a digit of", () => {
    expect(0.1 + 0.2 - 0.3).not.toBe(0);
    expect(tidy(0.1 + 0.2 - 0.3, 0.1, 0.2, 0.3)).toBe(0);
    expect(tidy(0, 100.3, 100)).toBe(0);
  });

  it("should make a negative zero a zero", () => {
    expect(tidy(-0)).toBe(0);
    expect(tidy(-0, 5)).toBe(0);
  });

  it("should leave what is not a finite number as it is", () => {
    expect(tidy(Number.NaN)).toBeNaN();
    expect(tidy(Infinity)).toBe(Infinity);
    expect(tidy(-Infinity)).toBe(-Infinity);
    expect(tidy(Infinity - 1, Infinity, 1)).toBe(Infinity);
  });

  it("should leave a number about as large as floats get as it is, rather than round it up to one that is not finite", () => {
    expect(tidy(Number.MAX_VALUE)).toBe(Number.MAX_VALUE);
    expect(tidy(-Number.MAX_VALUE)).toBe(-Number.MAX_VALUE);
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

  it("should leave a number too large for floats to count the steps it holds as it is", () => {
    expect(roundToStep(1, Number.MIN_VALUE)).toBe(1);
    expect(roundToStep(-1e300, 1e-300)).toBe(-1e300);
    expect(roundToStep(Number.MAX_VALUE, 1e15)).toBe(Number.MAX_VALUE);
  });

  it("should leave what is not a finite number as it is", () => {
    expect(roundToStep(Number.NaN, 0.5)).toBeNaN();
    expect(roundToStep(Infinity, 0.5)).toBe(Infinity);
    expect(roundToStep(-Infinity, 0.5)).toBe(-Infinity);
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

describe("nudge", () => {
  it("should move a position by the step, to the left, to the right, up or down", () => {
    expect(nudge({ x: 10, y: 20 }, EDirection.LEFT, 1)).toEqual({ x: 9, y: 20 });
    expect(nudge({ x: 10, y: 20 }, EDirection.RIGHT, 1)).toEqual({ x: 11, y: 20 });
    expect(nudge({ x: 10, y: 20 }, EDirection.UP, 1)).toEqual({ x: 10, y: 19 });
    expect(nudge({ x: 10, y: 20 }, EDirection.DOWN, 1)).toEqual({ x: 10, y: 21 });
  });

  it("should move by a step of any size", () => {
    expect(nudge({ x: 10, y: 20 }, EDirection.RIGHT, 0.5)).toEqual({ x: 10.5, y: 20 });
    expect(nudge({ x: 10, y: 20 }, EDirection.UP, 10)).toEqual({ x: 10, y: 10 });
  });

  it("should move past zero and beyond any edge", () => {
    expect(nudge({ x: 0.5, y: 0 }, EDirection.LEFT, 1)).toEqual({ x: -0.5, y: 0 });
    expect(nudge({ x: 640, y: 448 }, EDirection.DOWN, 5)).toEqual({ x: 640, y: 453 });
  });

  it("should leave no noise behind, however many nudges follow one another", () => {
    let point = { x: 0, y: 0.3 };

    for (let count = 0; count < 3; count++) {
      point = nudge(point, EDirection.RIGHT, 0.1);
    }

    expect(point).toEqual({ x: 0.3, y: 0.3 });
    expect(nudge({ x: 0.3, y: 0.3 }, EDirection.UP, 0.1)).toEqual({ x: 0.3, y: 0.2 });
  });

  it("should come home after a nudge there and back, however small beside the step the position is", () => {
    expect(10.89 - 10).not.toBe(0.89);
    expect(nudge(nudge({ x: 0.89, y: 0.09 }, EDirection.RIGHT, 10), EDirection.LEFT, 10)).toEqual({ x: 0.89, y: 0.09 });
    expect(nudge(nudge({ x: 0.89, y: 0.09 }, EDirection.DOWN, 1), EDirection.UP, 1)).toEqual({ x: 0.89, y: 0.09 });
    expect(nudge(nudge({ x: 6.29, y: 0 }, EDirection.LEFT, 100), EDirection.RIGHT, 100)).toEqual({ x: 6.29, y: 0 });
  });

  it("should leave no noise in a position much smaller than where it was nudged from", () => {
    expect(nudge({ x: -99.9, y: 0 }, EDirection.RIGHT, 100)).toEqual({ x: 0.1, y: 0 });
    expect(nudge({ x: 0, y: 10.3 }, EDirection.UP, 10)).toEqual({ x: 0, y: 0.3 });
    expect(nudge({ x: 0.3, y: 0 }, EDirection.LEFT, 0.3)).toEqual({ x: 0, y: 0 });
  });

  it("should leave the axis it does not move on exactly as it is", () => {
    const noisy = 0.1 + 0.2;

    expect(nudge({ x: 5, y: noisy }, EDirection.LEFT, 1).y).toBe(noisy);
    expect(nudge({ x: noisy, y: 5 }, EDirection.DOWN, 1).x).toBe(noisy);
  });

  it("should stay in place with a step of zero", () => {
    expect(nudge({ x: 10, y: 20 }, EDirection.LEFT, 0)).toEqual({ x: 10, y: 20 });
    expect(nudge({ x: 0, y: 0 }, EDirection.UP, 0)).toEqual({ x: 0, y: 0 });
  });

  it("should give a position of its own", () => {
    const point = { x: 1, y: 2 };

    expect(nudge(point, EDirection.LEFT, 0)).not.toBe(point);
  });
});
