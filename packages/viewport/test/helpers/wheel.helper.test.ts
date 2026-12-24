import type { TWheelMode } from "../../src/enums/wheel-mode.enum.ts";

import { describe, expect, it } from "vitest";

import { EWheelMode } from "../../src/enums/wheel-mode.enum.ts";
import { toWheelPixels, toZoomFactor } from "../../src/helpers/wheel.helper.ts";



/**
 * @description
 * Every unit a wheel tells its delta in
 */
const MODES: ReadonlyArray<TWheelMode> = [EWheelMode.PIXEL, EWheelMode.LINE, EWheelMode.PAGE];

/**
 * @description
 * What a notch of a mouse wheel zooms in by, and the most any delta does
 */
const NOTCH_IN = Math.exp(0.2);

/**
 * @description
 * What a notch of a mouse wheel zooms out by, and the most any delta does
 */
const NOTCH_OUT = Math.exp(-0.2);

describe("toWheelPixels", () => {
  it("should leave a delta in pixels as it is", () => {
    for (const delta of [0, 1, -1, 4.000244140625, 100, -120, 0.5]) {
      expect(toWheelPixels(delta, EWheelMode.PIXEL)).toBe(delta);
    }
  });

  it("should count three lines for the 100 pixels of a notch", () => {
    expect(toWheelPixels(3, EWheelMode.LINE)).toBeCloseTo(100, 9);
    expect(toWheelPixels(-3, EWheelMode.LINE)).toBeCloseTo(-100, 9);
    expect(toWheelPixels(1, EWheelMode.LINE)).toBeCloseTo(33.333333333, 9);
  });

  it("should count a page for 800 pixels", () => {
    expect(toWheelPixels(1, EWheelMode.PAGE)).toBe(800);
    expect(toWheelPixels(-0.5, EWheelMode.PAGE)).toBe(-400);
  });

  it("should give no pixels for no delta", () => {
    for (const mode of MODES) {
      expect(toWheelPixels(0, mode)).toBe(0);
      expect(toWheelPixels(-0, mode)).toBe(0);
    }
  });

  it("should stay finite for a delta too large to count in pixels", () => {
    expect(toWheelPixels(Number.MAX_VALUE, EWheelMode.PAGE)).toBe(Number.MAX_VALUE);
    expect(toWheelPixels(-Number.MAX_VALUE, EWheelMode.LINE)).toBe(-Number.MAX_VALUE);
  });

  it("should take a delta that is not a number for none", () => {
    for (const mode of MODES) {
      expect(toWheelPixels(Number.NaN, mode)).toBe(0);
    }
  });
});

describe("toZoomFactor", () => {
  it("should not zoom for no delta", () => {
    for (const mode of MODES) {
      for (const isPinch of [false, true]) {
        expect(toZoomFactor(0, mode, isPinch)).toBe(1);
        expect(toZoomFactor(-0, mode, isPinch)).toBe(1);
      }
    }
  });

  it("should zoom in for a delta below zero and out for one above", () => {
    for (const mode of MODES) {
      for (const isPinch of [false, true]) {
        expect(toZoomFactor(-0.5, mode, isPinch)).toBeGreaterThan(1);
        expect(toZoomFactor(0.5, mode, isPinch)).toBeLessThan(1);
      }
    }
  });

  it("should zoom by a little over a fifth for a notch of a mouse wheel", () => {
    expect(toZoomFactor(-100, EWheelMode.PIXEL, false)).toBeCloseTo(1.2214027581601699, 12);
    expect(toZoomFactor(100, EWheelMode.PIXEL, false)).toBeCloseTo(0.8187307530779818, 12);
  });

  it("should zoom the same for a notch told in lines as for one told in pixels", () => {
    expect(toZoomFactor(-3, EWheelMode.LINE, false)).toBeCloseTo(toZoomFactor(-100, EWheelMode.PIXEL, false), 12);
    expect(toZoomFactor(3, EWheelMode.LINE, false)).toBeCloseTo(toZoomFactor(100, EWheelMode.PIXEL, false), 12);
  });

  it("should zoom the same for many small deltas as for one that is their sum", () => {
    for (const isPinch of [false, true]) {
      const small = Array.from({ length: 16 }, () => toZoomFactor(-1.25, EWheelMode.PIXEL, isPinch));

      expect(small.reduce((zoom, factor) => zoom * factor, 1)).toBeCloseTo(toZoomFactor(-20, EWheelMode.PIXEL, isPinch), 12);
    }
  });

  it("should undo a delta with its opposite", () => {
    for (const mode of MODES) {
      for (const isPinch of [false, true]) {
        for (const delta of [0.01, 1, 4.000244140625, 53, 100, 120, 5000]) {
          expect(toZoomFactor(delta, mode, isPinch) * toZoomFactor(-delta, mode, isPinch)).toBeCloseTo(1, 12);
        }
      }
    }
  });

  it("should follow the fingers of a pinch, which is told as 100 times the natural logarithm of their spread", () => {
    for (const spread of [0.85, 0.99, 1.003, 1.1, 1.2]) {
      expect(toZoomFactor(-100 * Math.log(spread), EWheelMode.PIXEL, true)).toBeCloseTo(spread, 12);
    }
  });

  it("should zoom five times as far for a pixel of a pinch as for a pixel of a wheel", () => {
    expect(toZoomFactor(-4, EWheelMode.PIXEL, true)).toBeCloseTo(toZoomFactor(-20, EWheelMode.PIXEL, false), 12);
    expect(toZoomFactor(4, EWheelMode.PIXEL, true)).toBeCloseTo(toZoomFactor(20, EWheelMode.PIXEL, false), 12);
  });

  it("should zoom no further for a notch with the control key held than for one without", () => {
    expect(toZoomFactor(-100, EWheelMode.PIXEL, true)).toBe(toZoomFactor(-100, EWheelMode.PIXEL, false));
    expect(toZoomFactor(100, EWheelMode.PIXEL, true)).toBe(toZoomFactor(100, EWheelMode.PIXEL, false));
    expect(toZoomFactor(-3, EWheelMode.LINE, true)).toBe(NOTCH_IN);
  });

  it("should stop a large delta at what a notch gives", () => {
    expect(toZoomFactor(-101, EWheelMode.PIXEL, false)).toBe(NOTCH_IN);
    expect(toZoomFactor(-5000, EWheelMode.PIXEL, false)).toBe(NOTCH_IN);
    expect(toZoomFactor(5000, EWheelMode.PIXEL, false)).toBe(NOTCH_OUT);
    expect(toZoomFactor(-1, EWheelMode.PAGE, false)).toBe(NOTCH_IN);
    expect(toZoomFactor(40, EWheelMode.LINE, false)).toBe(NOTCH_OUT);
    expect(toZoomFactor(-Number.MAX_VALUE, EWheelMode.PAGE, true)).toBe(NOTCH_IN);
    expect(toZoomFactor(Number.MAX_VALUE, EWheelMode.PAGE, true)).toBe(NOTCH_OUT);
  });

  it("should not zoom for a delta that is not a number", () => {
    for (const mode of MODES) {
      expect(toZoomFactor(Number.NaN, mode, false)).toBe(1);
      expect(toZoomFactor(Number.NaN, mode, true)).toBe(1);
    }
  });
});
