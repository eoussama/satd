import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN, ZOOM_STOPS } from "../../src/consts/zoom.const.ts";
import { clampZoom, toNextZoomStop, toPreviousZoomStop } from "../../src/helpers/zoom.helper.ts";



describe("clampZoom", () => {
  it("should leave a zoom within the limits as it is", () => {
    for (const zoom of [ZOOM_MIN, 0.3, 1, 1.5, 17.25, ZOOM_MAX]) {
      expect(clampZoom(zoom)).toBe(zoom);
    }
  });

  it("should stop a zoom at the smallest", () => {
    for (const zoom of [0.049, 0, -0, -1, -Number.MAX_VALUE, Number.NEGATIVE_INFINITY]) {
      expect(clampZoom(zoom)).toBe(ZOOM_MIN);
    }
  });

  it("should stop a zoom at the largest", () => {
    for (const zoom of [64.001, 1000, Number.MAX_VALUE, Number.POSITIVE_INFINITY]) {
      expect(clampZoom(zoom)).toBe(ZOOM_MAX);
    }
  });

  it("should take what is not a number for 100%", () => {
    expect(clampZoom(Number.NaN)).toBe(1);
  });
});

describe("toNextZoomStop", () => {
  it("should go from each stop to the one above it", () => {
    for (const [index, stop] of ZOOM_STOPS.slice(1).entries()) {
      expect(toNextZoomStop(ZOOM_STOPS[index] ?? Number.NaN)).toBe(stop);
    }
  });

  it("should go from between two stops to the one above", () => {
    expect(toNextZoomStop(0.07)).toBe(0.1);
    expect(toNextZoomStop(0.9)).toBe(1);
    expect(toNextZoomStop(1.2)).toBe(1.5);
    expect(toNextZoomStop(1.999)).toBe(2);
    expect(toNextZoomStop(50)).toBe(ZOOM_MAX);
  });

  it("should stay at the largest zoom", () => {
    expect(toNextZoomStop(ZOOM_MAX)).toBe(ZOOM_MAX);
  });

  it("should step from the nearer limit when the zoom is outside them", () => {
    expect(toNextZoomStop(0)).toBe(0.1);
    expect(toNextZoomStop(-4)).toBe(0.1);
    expect(toNextZoomStop(1000)).toBe(ZOOM_MAX);
  });

  it("should take a zoom a hair off a stop for one on it", () => {
    expect(toNextZoomStop(1 - 1e-12)).toBe(1.5);
    expect(toNextZoomStop(1 + 1e-12)).toBe(1.5);
    expect(toNextZoomStop(1 - Number.EPSILON / 2)).toBe(1.5);
    expect(toNextZoomStop(1 + Number.EPSILON)).toBe(1.5);
    expect(toNextZoomStop(ZOOM_MAX * (1 - 1e-12))).toBe(ZOOM_MAX);
  });

  it("should take a zoom that is visibly below a stop for one below it", () => {
    expect(toNextZoomStop(0.9999)).toBe(1);
    expect(toNextZoomStop(63.99)).toBe(ZOOM_MAX);
  });

  it("should take a zoom for one on a stop up to a millionth below it, and no further", () => {
    expect(toNextZoomStop(1 - 9e-7)).toBe(1.5);
    expect(toNextZoomStop(1 - 2e-6)).toBe(1);
    expect(toNextZoomStop(48 * (1 - 9e-7))).toBe(ZOOM_MAX);
    expect(toNextZoomStop(48 * (1 - 2e-6))).toBe(48);
  });

  it("should step from 100% for what is not a number", () => {
    expect(toNextZoomStop(Number.NaN)).toBe(1.5);
  });
});

describe("toPreviousZoomStop", () => {
  it("should go from each stop to the one below it", () => {
    for (const [index, stop] of ZOOM_STOPS.slice(1).entries()) {
      expect(toPreviousZoomStop(stop)).toBe(ZOOM_STOPS[index]);
    }
  });

  it("should go from between two stops to the one below", () => {
    expect(toPreviousZoomStop(0.07)).toBe(ZOOM_MIN);
    expect(toPreviousZoomStop(0.9)).toBe(0.75);
    expect(toPreviousZoomStop(1.2)).toBe(1);
    expect(toPreviousZoomStop(2.001)).toBe(2);
    expect(toPreviousZoomStop(50)).toBe(48);
  });

  it("should stay at the smallest zoom", () => {
    expect(toPreviousZoomStop(ZOOM_MIN)).toBe(ZOOM_MIN);
  });

  it("should step from the nearer limit when the zoom is outside them", () => {
    expect(toPreviousZoomStop(1000)).toBe(48);
    expect(toPreviousZoomStop(0)).toBe(ZOOM_MIN);
    expect(toPreviousZoomStop(-4)).toBe(ZOOM_MIN);
  });

  it("should take a zoom a hair off a stop for one on it", () => {
    expect(toPreviousZoomStop(1 + 1e-12)).toBe(0.75);
    expect(toPreviousZoomStop(1 - 1e-12)).toBe(0.75);
    expect(toPreviousZoomStop(1 + Number.EPSILON)).toBe(0.75);
    expect(toPreviousZoomStop(1 - Number.EPSILON / 2)).toBe(0.75);
    expect(toPreviousZoomStop(ZOOM_MIN * (1 + 1e-12))).toBe(ZOOM_MIN);
  });

  it("should take a zoom that is visibly above a stop for one above it", () => {
    expect(toPreviousZoomStop(1.0001)).toBe(1);
    expect(toPreviousZoomStop(0.0501)).toBe(ZOOM_MIN);
  });

  it("should take a zoom for one on a stop up to a millionth above it, and no further", () => {
    expect(toPreviousZoomStop(1 + 9e-7)).toBe(0.75);
    expect(toPreviousZoomStop(1 + 2e-6)).toBe(1);
    expect(toPreviousZoomStop(0.1 * (1 + 9e-7))).toBe(ZOOM_MIN);
    expect(toPreviousZoomStop(0.1 * (1 + 2e-6))).toBe(0.1);
  });

  it("should step from 100% for what is not a number", () => {
    expect(toPreviousZoomStop(Number.NaN)).toBe(0.75);
  });
});
