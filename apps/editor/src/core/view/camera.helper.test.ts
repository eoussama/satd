import { worldToScreenRect, ZOOM_MIN } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { DEFAULT_VIEW_OPTIONS, FIT_PADDING, RULER_SIZE } from "../consts/view.const.ts";
import { fitView, getRulerInsets, getViewCenter, isSameCamera } from "./camera.helper.ts";



const RULERS = { ...DEFAULT_VIEW_OPTIONS, rulers: true };
const NO_RULERS = { ...DEFAULT_VIEW_OPTIONS, rulers: false };
const SCREEN = { x: 0, y: 0, width: 1920, height: 1080 };

describe("the camera helpers", () => {
  describe("getRulerInsets", () => {
    it("should be as thick as the rulers while they are shown", () => {
      expect(getRulerInsets(RULERS)).toEqual({ x: RULER_SIZE, y: RULER_SIZE });
    });

    it("should be nothing while the rulers are hidden", () => {
      expect(getRulerInsets(NO_RULERS)).toEqual({ x: 0, y: 0 });
    });
  });

  describe("getViewCenter", () => {
    it("should be the middle of the stage while the rulers are hidden", () => {
      expect(getViewCenter({ width: 800, height: 600 }, NO_RULERS)).toEqual({ x: 400, y: 300 });
    });

    it("should be the middle of what the rulers leave while they are shown", () => {
      expect(getViewCenter({ width: 800, height: 600 }, RULERS)).toEqual({ x: 400 + RULER_SIZE / 2, y: 300 + RULER_SIZE / 2 });
    });
  });

  describe("fitView", () => {
    it("should show the rectangle as wide as a stage that is too tall for it leaves room for", () => {
      const stage = { width: 1024, height: 2000 };
      const shown = worldToScreenRect(fitView(SCREEN, stage, NO_RULERS), SCREEN);

      expect(shown.x).toBeCloseTo(FIT_PADDING, 6);
      expect(shown.width).toBeCloseTo(stage.width - FIT_PADDING * 2, 6);
      expect(shown.y + shown.height / 2).toBeCloseTo(stage.height / 2, 6);
    });

    it("should show the rectangle as tall as a stage that is too wide for it leaves room for", () => {
      const stage = { width: 3000, height: 600 };
      const shown = worldToScreenRect(fitView(SCREEN, stage, NO_RULERS), SCREEN);

      expect(shown.y).toBeCloseTo(FIT_PADDING, 6);
      expect(shown.height).toBeCloseTo(stage.height - FIT_PADDING * 2, 6);
      expect(shown.x + shown.width / 2).toBeCloseTo(stage.width / 2, 6);
    });

    it("should keep the rectangle clear of the rulers, in the middle of what they leave", () => {
      const stage = { width: 1024, height: 2000 };
      const shown = worldToScreenRect(fitView(SCREEN, stage, RULERS), SCREEN);

      expect(shown.x).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
      expect(shown.width).toBeCloseTo(stage.width - RULER_SIZE - FIT_PADDING * 2, 6);
      expect(shown.y + shown.height / 2).toBeCloseTo((stage.height + RULER_SIZE) / 2, 6);
    });

    it("should keep the proportions of the rectangle", () => {
      const shown = worldToScreenRect(fitView(SCREEN, { width: 900, height: 700 }, RULERS), SCREEN);

      expect(shown.width / shown.height).toBeCloseTo(1920 / 1080, 6);
    });

    it("should stop at the smallest zoom on a stage with no room at all", () => {
      expect(fitView(SCREEN, { width: 40, height: 40 }, RULERS).zoom).toBe(ZOOM_MIN);
      expect(fitView(SCREEN, { width: 0, height: 0 }, RULERS).zoom).toBe(ZOOM_MIN);
    });
  });

  describe("isSameCamera", () => {
    it("should tell cameras at the same place and the same zoom", () => {
      expect(isSameCamera({ x: 1, y: 2, zoom: 3 }, { x: 1, y: 2, zoom: 3 })).toBe(true);
    });

    it("should tell apart cameras that differ in anything", () => {
      expect(isSameCamera({ x: 1, y: 2, zoom: 3 }, { x: 0, y: 2, zoom: 3 })).toBe(false);
      expect(isSameCamera({ x: 1, y: 2, zoom: 3 }, { x: 1, y: 0, zoom: 3 })).toBe(false);
      expect(isSameCamera({ x: 1, y: 2, zoom: 3 }, { x: 1, y: 2, zoom: 4 })).toBe(false);
    });
  });
});
