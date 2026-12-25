import { describe, expect, it } from "vitest";

import { GRID_MAJOR_SPACING, GRID_MINOR_SPACING } from "../consts/stage.const.ts";
import { getGridSteps } from "./grid.helper.ts";



describe("the steps of the grid", () => {
  it("should draw the lines as far apart as the grid is large, with every fifth one major, when there is room", () => {
    expect(getGridSteps(10, 4)).toEqual({ minor: 10, major: 50 });
    expect(getGridSteps(8, 2)).toEqual({ minor: 8, major: 40 });
  });

  it("should draw the lines down to the least distance, and leave them out below it", () => {
    expect(getGridSteps(10, GRID_MINOR_SPACING / 10).minor).toBe(10);
    expect(getGridSteps(10, GRID_MINOR_SPACING / 10 - 0.001).minor).toBeNull();
  });

  it("should spread the major lines to every 10th, 50th and 100th line as the zoom goes down", () => {
    expect(getGridSteps(10, 0.8)).toEqual({ minor: 10, major: 50 });
    expect(getGridSteps(10, 0.5)).toEqual({ minor: null, major: 100 });
    expect(getGridSteps(10, 0.1)).toEqual({ minor: null, major: 500 });
    expect(getGridSteps(10, 0.05)).toEqual({ minor: null, major: 1000 });
  });

  it("should keep the major lines the least distance apart at any zoom", () => {
    for (const pixelsPerUnit of [0.022, 0.3, 1, 1.41, 7, 60, 768]) {
      for (const size of [1, 5, 10, 16, 50, 320]) {
        expect(getGridSteps(size, pixelsPerUnit).major * pixelsPerUnit).toBeGreaterThanOrEqual(GRID_MAJOR_SPACING);
      }
    }
  });

  it("should put every major line on a line of the grid", () => {
    for (const pixelsPerUnit of [0.022, 0.3, 1.41, 60]) {
      expect(getGridSteps(16, pixelsPerUnit).major % 16).toBe(0);
    }
  });

  it("should end rather than search forever when a unit takes no room at all", () => {
    expect(getGridSteps(10, 0).minor).toBeNull();
    expect(Number.isFinite(getGridSteps(10, 0).major)).toBe(true);
  });
});
