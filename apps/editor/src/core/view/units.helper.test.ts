import { describe, expect, it } from "vitest";

import { canvasToWorld, getScreenRect, getUnitSize, worldToCanvas, worldToCanvasRect } from "./units.helper.ts";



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

  describe("canvasToWorld", () => {
    it("should keep the origin at the origin", () => {
      expect(canvasToWorld({ x: 0, y: 0 }, FULL_HD)).toEqual({ x: 0, y: 0 });
    });

    it("should put the middle of the canvas in the middle of the screen", () => {
      expect(canvasToWorld({ x: 320, y: 224 }, FULL_HD)).toEqual({ x: 960, y: 540 });
    });

    it("should put the far corner of the canvas at the far corner of the screen", () => {
      expect(canvasToWorld({ x: 640, y: 448 }, FULL_HD)).toEqual({ x: 1920, y: 1080 });
    });

    it("should give the pixels the rendering reference gives for 1920 by 1080", () => {
      const documented = canvasToWorld({ x: 320, y: 240 }, FULL_HD);
      const fractional = canvasToWorld({ x: 497.5, y: 101.25 }, FULL_HD);

      expect(documented.x).toBe(960);
      expect(documented.y).toBeCloseTo(578.57, 2);
      expect(fractional.x).toBe(1492.5);
      expect(fractional.y).toBeCloseTo(244.08, 2);
    });

    it("should leave a place off the screen off the screen, on either side", () => {
      expect(canvasToWorld({ x: -10, y: 500 }, NATIVE)).toEqual({ x: -10, y: 500 });
    });
  });

  describe("worldToCanvas", () => {
    it("should give back the place canvasToWorld was given", () => {
      const point = { x: 497.5, y: 101.25 };
      const back = worldToCanvas(canvasToWorld(point, FULL_HD), FULL_HD);

      expect(back.x).toBeCloseTo(point.x, 10);
      expect(back.y).toBeCloseTo(point.y, 10);
    });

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
