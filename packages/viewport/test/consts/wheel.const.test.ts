import { describe, expect, it } from "vitest";

import { PINCH_ZOOM_RATE, WHEEL_LINE_PIXELS, WHEEL_PAGE_PIXELS, WHEEL_ZOOM_MAX_STEP, WHEEL_ZOOM_RATE } from "../../src/consts/wheel.const.ts";



describe("the wheel units", () => {
  it("should count three lines for the 100 pixels of a notch", () => {
    expect(WHEEL_LINE_PIXELS * 3).toBeCloseTo(100, 12);
  });

  it("should count a page for 800 pixels", () => {
    expect(WHEEL_PAGE_PIXELS).toBe(800);
  });
});

describe("the wheel zoom rates", () => {
  it("should zoom by e^0.2 for the 100 pixels of a notch", () => {
    expect(WHEEL_ZOOM_RATE).toBe(0.002);
    expect(WHEEL_ZOOM_RATE * 100).toBeCloseTo(0.2, 12);
  });

  it("should undo the 100 times the natural logarithm a pinch is told as", () => {
    expect(PINCH_ZOOM_RATE).toBe(0.01);
    expect(PINCH_ZOOM_RATE * 100).toBe(1);
  });

  it("should let no delta zoom further than a notch does", () => {
    expect(WHEEL_ZOOM_MAX_STEP).toBe(0.2);
    expect(WHEEL_ZOOM_MAX_STEP).toBeCloseTo(WHEEL_ZOOM_RATE * 100, 12);
  });
});
