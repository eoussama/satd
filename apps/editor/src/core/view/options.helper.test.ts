import { describe, expect, it } from "vitest";

import { DEFAULT_VIEW_OPTIONS, GRID_SIZE_MAX, GRID_SIZE_MIN, GRID_SIZES } from "../consts/view.const.ts";
import { clampGridSize, isSameViewOptions } from "./options.helper.ts";



describe("the view options helpers", () => {
  describe("clampGridSize", () => {
    it("should keep every size the editor offers", () => {
      expect(GRID_SIZES.map(clampGridSize)).toEqual(GRID_SIZES);
    });

    it("should round a size to a whole number of units", () => {
      expect(clampGridSize(7.6)).toBe(8);
    });

    it("should stop at the smallest and the largest a grid can be", () => {
      expect(clampGridSize(0)).toBe(GRID_SIZE_MIN);
      expect(clampGridSize(-10)).toBe(GRID_SIZE_MIN);
      expect(clampGridSize(5000)).toBe(GRID_SIZE_MAX);
    });

    it("should take the smallest for what is not a number", () => {
      expect(clampGridSize(Number.NaN)).toBe(GRID_SIZE_MIN);
    });
  });

  describe("isSameViewOptions", () => {
    it("should tell options that differ in nothing", () => {
      expect(isSameViewOptions(DEFAULT_VIEW_OPTIONS, { ...DEFAULT_VIEW_OPTIONS })).toBe(true);
    });

    it("should tell apart options that differ in anything", () => {
      expect(isSameViewOptions(DEFAULT_VIEW_OPTIONS, { ...DEFAULT_VIEW_OPTIONS, grid: !DEFAULT_VIEW_OPTIONS.grid })).toBe(false);
      expect(isSameViewOptions(DEFAULT_VIEW_OPTIONS, { ...DEFAULT_VIEW_OPTIONS, rulers: !DEFAULT_VIEW_OPTIONS.rulers })).toBe(false);
      expect(isSameViewOptions(DEFAULT_VIEW_OPTIONS, { ...DEFAULT_VIEW_OPTIONS, snapping: !DEFAULT_VIEW_OPTIONS.snapping })).toBe(false);
      expect(isSameViewOptions(DEFAULT_VIEW_OPTIONS, { ...DEFAULT_VIEW_OPTIONS, gridSize: 16 })).toBe(false);
    });
  });

  describe("the options as they come", () => {
    it("should have a grid of a size the editor offers", () => {
      expect(GRID_SIZES).toContain(DEFAULT_VIEW_OPTIONS.gridSize);
    });
  });
});
