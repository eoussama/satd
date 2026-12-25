import { describe, expect, it } from "vitest";

import { getPositionDecimals, readCursor } from "./cursor.helper.ts";



const FULL_HD = { width: 1920, height: 1080 };

describe("the cursor helpers", () => {
  describe("getPositionDecimals", () => {
    it("should show no decimals while a unit takes a pixel or less", () => {
      expect(getPositionDecimals(0.2)).toBe(0);
      expect(getPositionDecimals(1)).toBe(0);
    });

    it("should show one more decimal for each ten times as many pixels a unit takes", () => {
      expect(getPositionDecimals(1.4)).toBe(1);
      expect(getPositionDecimals(10)).toBe(1);
      expect(getPositionDecimals(13)).toBe(2);
      expect(getPositionDecimals(100)).toBe(2);
      expect(getPositionDecimals(192)).toBe(3);
    });

    it("should stop at three decimals", () => {
      expect(getPositionDecimals(50000)).toBe(3);
    });

    it("should show none for a unit that takes no room at all", () => {
      expect(getPositionDecimals(0)).toBe(0);
    });
  });

  describe("readCursor", () => {
    it("should tell the corner of the game's screen as the origin, both ways", () => {
      const readout = readCursor({ x: 52, y: 185 }, { x: -104, y: -370, zoom: 0.5 }, FULL_HD);

      expect(readout.units).toEqual({ x: 0, y: 0 });
      expect(readout.pixels).toEqual({ x: 0, y: 0 });
    });

    it("should tell the middle of the screen as the middle of the canvas, whatever the screen", () => {
      const readout = readCursor({ x: 480, y: 270 }, { x: 0, y: 0, zoom: 0.5 }, FULL_HD);

      expect(readout.units).toEqual({ x: 320, y: 224 });
      expect(readout.pixels).toEqual({ x: 960, y: 540 });
    });

    it("should tell the pixel the pointer is on, not the one it is nearest to", () => {
      const readout = readCursor({ x: 10.9, y: 10.1 }, { x: 0, y: 0, zoom: 1 }, FULL_HD);

      expect(readout.pixels).toEqual({ x: 10, y: 10 });
    });

    it("should tell a pointer off the screen below zero before it, and past its size beyond it", () => {
      const before = readCursor({ x: 0, y: 0 }, { x: -30, y: -24.107, zoom: 1 }, FULL_HD);
      const beyond = readCursor({ x: 2000, y: 1200 }, { x: 0, y: 0, zoom: 1 }, FULL_HD);

      expect(before.units.x).toBe(-10);
      expect(before.units.y).toBeCloseTo(-10, 3);
      expect(before.pixels).toEqual({ x: -30, y: -25 });
      expect(beyond.units.x).toBeGreaterThan(640);
      expect(beyond.units.y).toBeGreaterThan(448);
    });

    it("should show the decimals the axis with the most pixels to a unit is worth", () => {
      expect(readCursor({ x: 0, y: 0 }, { x: 0, y: 0, zoom: 0.45 }, FULL_HD).decimals).toBe(1);
      expect(readCursor({ x: 0, y: 0 }, { x: 0, y: 0, zoom: 0.3 }, FULL_HD).decimals).toBe(0);
      expect(readCursor({ x: 0, y: 0 }, { x: 0, y: 0, zoom: 4 }, FULL_HD).decimals).toBe(2);
    });
  });
});
