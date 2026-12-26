import { describe, expect, it } from "vitest";

import { formatZoom, parseZoom } from "./zoom.helper.ts";



describe("the zoom helpers", () => {
  describe("formatZoom", () => {
    it("should write a zoom as a percentage", () => {
      expect(formatZoom(1)).toBe("100%");
      expect(formatZoom(0.05)).toBe("5%");
      expect(formatZoom(64)).toBe("6400%");
    });

    it("should round to a whole percentage", () => {
      expect(formatZoom(0.4712)).toBe("47%");
      expect(formatZoom(0.475)).toBe("48%");
      expect(formatZoom(1.5)).toBe("150%");
    });
  });

  describe("parseZoom", () => {
    it("should read one as a French or a Japanese keyboard writes it", () => {
      expect(parseZoom("150\u202F%")).toBe(1.5);
      expect(parseZoom("12,5\u00A0%")).toBe(0.125);
      expect(parseZoom("\uFF11\uFF15\uFF10\uFF05")).toBe(1.5);
    });

    it("should read a percentage, with or without its sign", () => {
      expect(parseZoom("150")).toBe(1.5);
      expect(parseZoom("150%")).toBe(1.5);
      expect(parseZoom("  75 % ")).toBe(0.75);
    });

    it("should read a percentage with decimals, written with a point or a comma", () => {
      expect(parseZoom("12.5")).toBe(0.125);
      expect(parseZoom("12,5%")).toBe(0.125);
      expect(parseZoom(".5")).toBe(0.005);
    });

    it("should read what formatZoom writes", () => {
      expect(parseZoom(formatZoom(0.47))).toBeCloseTo(0.47, 10);
    });

    it("should read nothing from what is not a percentage above zero", () => {
      expect(parseZoom("")).toBeNull();
      expect(parseZoom("%")).toBeNull();
      expect(parseZoom("fit")).toBeNull();
      expect(parseZoom("-50")).toBeNull();
      expect(parseZoom("0")).toBeNull();
      expect(parseZoom("1e3")).toBeNull();
      expect(parseZoom("100%%")).toBeNull();
      expect(parseZoom("1.2.3")).toBeNull();
    });
  });
});
