import { describe, expect, it } from "vitest";

import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



describe("the lengths of the stage in device pixels", () => {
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
