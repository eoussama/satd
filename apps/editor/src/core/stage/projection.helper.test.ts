import { describe, expect, it } from "vitest";

import { getLineWidth, getProjection, projectRect, projectX, projectY, toDevicePixels } from "./projection.helper.ts";



describe("the projection of a frame", () => {
  describe("getProjection", () => {
    it("should scale the world by the zoom on a display of one device pixel to a pixel", () => {
      expect(getProjection({ camera: { x: -40, y: -60, zoom: 0.5 }, ratio: 1 })).toEqual({ x: -40, y: -60, scale: 0.5 });
    });

    it("should scale the world by the zoom and by the pixel ratio of the display", () => {
      expect(getProjection({ camera: { x: 0, y: 0, zoom: 1.5 }, ratio: 2 }).scale).toBe(3);
    });

    it("should put the origin of the world on the corner of a device pixel, moving the camera by half a pixel at most", () => {
      const projection = getProjection({ camera: { x: -40.3, y: 12.71, zoom: 0.47 }, ratio: 1.5 });

      expect(Number.isInteger(Math.round(projection.x * projection.scale * 1e9) / 1e9)).toBe(true);
      expect(Number.isInteger(Math.round(projection.y * projection.scale * 1e9) / 1e9)).toBe(true);
      expect(Math.abs(projection.x + 40.3) * projection.scale).toBeLessThanOrEqual(0.5);
      expect(Math.abs(projection.y - 12.71) * projection.scale).toBeLessThanOrEqual(0.5);
    });

    it("should keep the scale of the largest zoom on a dense display, which is beyond what a camera zooms to", () => {
      expect(getProjection({ camera: { x: 0, y: 0, zoom: 64 }, ratio: 3 }).scale).toBe(192);
    });
  });

  describe("projecting", () => {
    const projection = { x: -40, y: -60, scale: 0.5 };

    it("should put a world point on a whole device pixel", () => {
      expect(projectX(projection, 0)).toBe(20);
      expect(projectY(projection, 0)).toBe(30);
      expect(projectX(projection, 1920)).toBe(980);
      expect(projectX(projection, 0.9)).toBe(20);
      expect(projectX(projection, 1.1)).toBe(21);
    });

    it("should put each edge of a rectangle on the edge of a device pixel", () => {
      expect(projectRect(projection, { x: 0, y: 0, width: 1920, height: 1080 })).toEqual({ x: 20, y: 30, width: 960, height: 540 });
      expect(projectRect(projection, { x: 0.9, y: 0.9, width: 9.2, height: 9.2 })).toEqual({ x: 20, y: 30, width: 5, height: 5 });
    });

    it("should tell a rectangle given from its far side from its near one", () => {
      expect(projectRect(projection, { x: 100, y: 100, width: -100, height: -50 })).toEqual({ x: 20, y: 55, width: 50, height: 25 });
    });
  });

  describe("toDevicePixels", () => {
    it("should take a whole number of device pixels", () => {
      expect(toDevicePixels(1, 1)).toBe(1);
      expect(toDevicePixels(1, 2)).toBe(2);
      expect(toDevicePixels(20, 1.5)).toBe(30);
      expect(toDevicePixels(1, 1.25)).toBe(1);
    });

    it("should never take less than one, however little a pixel is on the display", () => {
      expect(toDevicePixels(1, 0.25)).toBe(1);
    });
  });

  describe("getLineWidth", () => {
    it("should be one device pixel where a CSS pixel takes one, and as many as it takes where it takes more", () => {
      expect(getLineWidth(1)).toBe(1);
      expect(getLineWidth(2)).toBe(2);
      expect(getLineWidth(3)).toBe(3);
    });

    it("should be the whole device pixels that fit in a CSS pixel, as the border a browser draws is", () => {
      expect(getLineWidth(1.25)).toBe(1);
      expect(getLineWidth(1.5)).toBe(1);
      expect(getLineWidth(1.75)).toBe(1);
      expect(getLineWidth(2.5)).toBe(2);
    });

    it("should never be less than one, however little a pixel is on the display", () => {
      expect(getLineWidth(0.5)).toBe(1);
    });
  });
});
