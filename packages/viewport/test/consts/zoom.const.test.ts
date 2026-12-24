import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN, ZOOM_STOPS } from "../../src/consts/zoom.const.ts";



describe("the zoom limits", () => {
  it("should run from 5% to 6400%", () => {
    expect(ZOOM_MIN).toBe(0.05);
    expect(ZOOM_MAX).toBe(64);
  });
});

describe("the zoom stops", () => {
  it("should be the ladder a step in or out climbs", () => {
    expect(ZOOM_STOPS).toEqual([0.05, 0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64]);
  });

  it("should start at the smallest zoom and end at the largest", () => {
    expect(ZOOM_STOPS[0]).toBe(ZOOM_MIN);
    expect(ZOOM_STOPS.at(-1)).toBe(ZOOM_MAX);
  });

  it("should grow from each stop to the next", () => {
    for (const [index, stop] of ZOOM_STOPS.slice(1).entries()) {
      expect(stop).toBeGreaterThan(ZOOM_STOPS[index] ?? Number.NaN);
    }
  });

  it("should stop at 100%", () => {
    expect(ZOOM_STOPS).toContain(1);
  });

  it("should never step by more than two and a half times", () => {
    for (const [index, stop] of ZOOM_STOPS.slice(1).entries()) {
      expect(stop / (ZOOM_STOPS[index] ?? Number.NaN)).toBeLessThanOrEqual(2.5);
    }
  });
});
