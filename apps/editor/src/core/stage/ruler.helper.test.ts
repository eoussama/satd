import { describe, expect, it } from "vitest";

import { RULER_LABEL_SPACING } from "../consts/stage.const.ts";
import { formatRulerValue, getRulerScale } from "./ruler.helper.ts";



describe("the rulers", () => {
  describe("their scale", () => {
    it("should number every 50 units when the game's screen is fitted on a common display", () => {
      expect(getRulerScale(1.41)).toEqual({ step: 50, divisions: 5, decimals: 0 });
    });

    it("should step through 1, 2 and 5 times the powers of ten as the zoom goes up", () => {
      expect(getRulerScale(0.5).step).toBe(200);
      expect(getRulerScale(1).step).toBe(100);
      expect(getRulerScale(2).step).toBe(50);
      expect(getRulerScale(4).step).toBe(20);
      expect(getRulerScale(8).step).toBe(10);
      expect(getRulerScale(16).step).toBe(5);
      expect(getRulerScale(40).step).toBe(2);
      expect(getRulerScale(64).step).toBe(1);
    });

    it("should go below a unit at the largest zooms, with the decimals that takes", () => {
      expect(getRulerScale(128)).toEqual({ step: 0.5, divisions: 5, decimals: 1 });
      expect(getRulerScale(320)).toEqual({ step: 0.2, divisions: 4, decimals: 1 });
      expect(getRulerScale(768)).toEqual({ step: 0.1, divisions: 5, decimals: 1 });
      expect(getRulerScale(2000)).toEqual({ step: 0.05, divisions: 5, decimals: 2 });
    });

    it("should go far above a unit at the smallest zooms", () => {
      expect(getRulerScale(0.022)).toEqual({ step: 5000, divisions: 5, decimals: 0 });
    });

    it("should put three ticks between two numbers where the step starts with a 2, and four otherwise", () => {
      expect(getRulerScale(4).divisions).toBe(4);
      expect(getRulerScale(40).divisions).toBe(4);
      expect(getRulerScale(2).divisions).toBe(5);
      expect(getRulerScale(8).divisions).toBe(5);
    });

    it("should keep the numbers the least distance apart at any zoom, and no more than two and a half times as far", () => {
      for (const pixelsPerUnit of [0.022, 0.07, 0.3, 1, 1.41, 3, 7, 19, 60, 333, 768]) {
        const spacing = getRulerScale(pixelsPerUnit).step * pixelsPerUnit;

        expect(spacing).toBeGreaterThanOrEqual(RULER_LABEL_SPACING - 1e-9);
        expect(spacing).toBeLessThanOrEqual(RULER_LABEL_SPACING * 2.5 + 1e-9);
      }
    });

    it("should take the step that is exactly far enough", () => {
      expect(getRulerScale(RULER_LABEL_SPACING / 100).step).toBe(100);
      expect(getRulerScale(RULER_LABEL_SPACING / 20).step).toBe(20);
    });
  });

  describe("their numbers", () => {
    it("should write whole numbers without decimals", () => {
      expect(formatRulerValue(150, 0)).toBe("150");
      expect(formatRulerValue(-50, 0)).toBe("-50");
    });

    it("should write the decimals of the step, and hide what adding steps up leaves behind", () => {
      expect(formatRulerValue(0.1 * 3, 1)).toBe("0.3");
      expect(formatRulerValue(12.5, 1)).toBe("12.5");
      expect(formatRulerValue(7, 2)).toBe("7.00");
    });

    it("should write zero without a sign", () => {
      expect(formatRulerValue(-0, 0)).toBe("0");
      expect(formatRulerValue(-0.0000001, 1)).toBe("0.0");
    });
  });
});
