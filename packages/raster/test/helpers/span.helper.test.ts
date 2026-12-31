import { describe, expect, it } from "vitest";

import { getPixelSpan } from "../../src/helpers/span.helper.ts";



describe("getPixelSpan", () => {
  it("should cover the pixel whose center lies on the first edge, and not the one whose center lies on the last", () => {
    expect(getPixelSpan(2, 5, 10)).toEqual({ start: 2, end: 5 });
  });

  it("should cover the pixels whose centers lie between two fractional edges", () => {
    expect(getPixelSpan(2.3, 5.3, 10)).toEqual({ start: 3, end: 6 });
    expect(getPixelSpan(2.5, 5.5, 10)).toEqual({ start: 3, end: 6 });
    expect(getPixelSpan(1.999, 5.001, 10)).toEqual({ start: 2, end: 6 });
  });

  it("should cover a single pixel whose center lies between two edges less than a pixel apart", () => {
    expect(getPixelSpan(2.9, 3.1, 10)).toEqual({ start: 3, end: 4 });
    expect(getPixelSpan(3, 3.1, 10)).toEqual({ start: 3, end: 4 });
  });

  it("should cover nothing between two edges that hold no center", () => {
    expect(getPixelSpan(2.1, 2.9, 10)).toEqual({ start: 3, end: 3 });
    expect(getPixelSpan(2.9, 3, 10)).toEqual({ start: 3, end: 3 });
  });

  it("should cover nothing between two edges at the same place", () => {
    expect(getPixelSpan(4, 4, 10)).toEqual({ start: 4, end: 4 });
    expect(getPixelSpan(4.5, 4.5, 10)).toEqual({ start: 5, end: 5 });
  });

  it("should cover the same pixels when the edges are turned around", () => {
    expect(getPixelSpan(5.3, 2.3, 10)).toEqual(getPixelSpan(2.3, 5.3, 10));
    expect(getPixelSpan(5, 2, 10)).toEqual({ start: 2, end: 5 });
  });

  it("should cover columns 301 to 330 for the sprite the reference draws from 300.3 to 330.3", () => {
    expect(getPixelSpan(300.3, 330.3, 1920)).toEqual({ start: 301, end: 331 });
  });

  it("should leave no pixel out and paint none twice where two rectangles share an edge", () => {
    for (const edge of [3, 3.25, 3.5, 3.75]) {
      expect(getPixelSpan(0, edge, 10).end).toBe(getPixelSpan(edge, 10, 10).start);
    }
  });

  it("should cut off what lies off the surface", () => {
    expect(getPixelSpan(-3.5, 2.5, 10)).toEqual({ start: 0, end: 3 });
    expect(getPixelSpan(7.5, 12, 10)).toEqual({ start: 8, end: 10 });
    expect(getPixelSpan(-100, 100, 10)).toEqual({ start: 0, end: 10 });
  });

  it("should cover nothing for a rectangle that lies off the surface", () => {
    expect(getPixelSpan(-5, -1, 10)).toEqual({ start: 0, end: 0 });
    expect(getPixelSpan(12, 15, 10)).toEqual({ start: 10, end: 10 });
    expect(getPixelSpan(10, 15, 10)).toEqual({ start: 10, end: 10 });
  });

  it("should count from the first pixel of the screen where the surface is a part of it", () => {
    expect(getPixelSpan(3.5, 12.5, 5, 6)).toEqual({ start: 6, end: 11 });
    expect(getPixelSpan(7.5, 9, 5, 6)).toEqual({ start: 8, end: 9 });
    expect(getPixelSpan(0, 5, 5, 6)).toEqual({ start: 6, end: 6 });
    expect(getPixelSpan(Number.NaN, 9, 5, 6)).toEqual({ start: 6, end: 6 });
  });

  it("should cover the last pixel of the surface up to its far edge", () => {
    expect(getPixelSpan(9, 10, 10)).toEqual({ start: 9, end: 10 });
    expect(getPixelSpan(8.5, 9.5, 10)).toEqual({ start: 9, end: 10 });
  });

  it("should cover nothing when an edge is not a finite number", () => {
    for (const edge of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(getPixelSpan(edge, 5, 10)).toEqual({ start: 0, end: 0 });
      expect(getPixelSpan(5, edge, 10)).toEqual({ start: 0, end: 0 });
    }
  });
});
