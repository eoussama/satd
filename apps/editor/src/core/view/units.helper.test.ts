import { describe, expect, it } from "vitest";

import { getScreenRect, getUnitSize, worldToCanvas, worldToCanvasRect } from "./units.helper.ts";



const FULL_HD = { width: 1920, height: 1080 };
const CLASSIC = { width: 640, height: 480 };
const NATIVE = { width: 640, height: 448 };

describe("the unit conversions", () => {
  describe("getUnitSize", () => {
    it("should give a unit of one pixel each way on a screen the size of the canvas", () => {
      expect(getUnitSize(NATIVE)).toEqual({ x: 1, y: 1 });
    });

    it("should scale each axis by itself, as the game stretches the canvas over the screen", () => {
      expect(getUnitSize(FULL_HD).x).toBe(3);
      expect(getUnitSize(FULL_HD).y).toBeCloseTo(2.4107, 4);
      expect(getUnitSize(CLASSIC).x).toBe(1);
      expect(getUnitSize(CLASSIC).y).toBeCloseTo(1.0714, 4);
    });
  });

  describe("worldToCanvas", () => {
    it("should count the middle of any screen as the middle of the canvas", () => {
      expect(worldToCanvas({ x: 960, y: 540 }, FULL_HD)).toEqual({ x: 320, y: 224 });
      expect(worldToCanvas({ x: 320, y: 240 }, CLASSIC)).toEqual({ x: 320, y: 224 });
    });
  });

  describe("worldToCanvasRect", () => {
    it("should bring a rectangle of the screen back to units: 300 by 241.1 pixels are 100 units square", () => {
      const rect = worldToCanvasRect({ x: 30, y: 1080 * 20 / 448, width: 300, height: 1080 * 100 / 448 }, FULL_HD);

      expect(rect.x).toBe(10);
      expect(rect.y).toBeCloseTo(20, 9);
      expect(rect.width).toBe(100);
      expect(rect.height).toBeCloseTo(100, 9);
    });

    it("should take the whole screen to the whole canvas", () => {
      expect(worldToCanvasRect({ x: 0, y: 0, width: 640, height: 480 }, CLASSIC)).toEqual({ x: 0, y: 0, width: 640, height: 448 });
    });
  });

  describe("getScreenRect", () => {
    it("should put the game's screen at the origin of the world, as large as the target screen", () => {
      expect(getScreenRect(FULL_HD)).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
    });
  });
});
