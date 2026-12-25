import { describe, expect, it } from "vitest";

import { createSpan, growSpan, isPointInRectangle, normalizeRectangle, toSpanRectangle } from "../../src/helpers/rectangle.helper.ts";



describe("normalizeRectangle", () => {
  it("should leave a rectangle that is the right way around as it is", () => {
    expect(normalizeRectangle({ left: 10, top: 20, right: 30, bottom: 40 })).toEqual({ left: 10, top: 20, right: 30, bottom: 40 });
  });

  it("should swap the left and right edges of a rectangle that is turned around across", () => {
    expect(normalizeRectangle({ left: 30, top: 20, right: 10, bottom: 40 })).toEqual({ left: 10, top: 20, right: 30, bottom: 40 });
  });

  it("should swap the top and bottom edges of a rectangle that is turned upside down", () => {
    expect(normalizeRectangle({ left: 10, top: 40, right: 30, bottom: 20 })).toEqual({ left: 10, top: 20, right: 30, bottom: 40 });
  });

  it("should swap both pairs of a rectangle that is turned around both ways", () => {
    expect(normalizeRectangle({ left: 30.5, top: 40.5, right: -10.5, bottom: -20.5 })).toEqual({ left: -10.5, top: -20.5, right: 30.5, bottom: 40.5 });
  });

  it("should leave a rectangle with no size as it is", () => {
    expect(normalizeRectangle({ left: 10, top: 20, right: 10, bottom: 20 })).toEqual({ left: 10, top: 20, right: 10, bottom: 20 });
  });

  it("should not change the rectangle it is given", () => {
    const rectangle = Object.freeze({ left: 30, top: 40, right: 10, bottom: 20 });

    expect(normalizeRectangle(rectangle)).not.toBe(rectangle);
    expect(rectangle).toEqual({ left: 30, top: 40, right: 10, bottom: 20 });
  });
});

describe("isPointInRectangle", () => {
  const rectangle = { left: 10, top: 20, right: 30, bottom: 40 };

  it("should hold a point that lies inside", () => {
    expect(isPointInRectangle(rectangle, { x: 20, y: 30 })).toBe(true);
    expect(isPointInRectangle(rectangle, { x: 29.5, y: 39.5 })).toBe(true);
  });

  it("should hold a point on its left edge and on its top edge", () => {
    expect(isPointInRectangle(rectangle, { x: 10, y: 30 })).toBe(true);
    expect(isPointInRectangle(rectangle, { x: 20, y: 20 })).toBe(true);
    expect(isPointInRectangle(rectangle, { x: 10, y: 20 })).toBe(true);
  });

  it("should not hold a point on its right edge or on its bottom edge", () => {
    expect(isPointInRectangle(rectangle, { x: 30, y: 30 })).toBe(false);
    expect(isPointInRectangle(rectangle, { x: 20, y: 40 })).toBe(false);
    expect(isPointInRectangle(rectangle, { x: 29, y: 39 })).toBe(true);
  });

  it("should not hold a point that lies off any of its sides", () => {
    expect(isPointInRectangle(rectangle, { x: 9.9, y: 30 })).toBe(false);
    expect(isPointInRectangle(rectangle, { x: 30.1, y: 30 })).toBe(false);
    expect(isPointInRectangle(rectangle, { x: 20, y: 19.9 })).toBe(false);
    expect(isPointInRectangle(rectangle, { x: 20, y: 40.1 })).toBe(false);
  });

  it("should hold no point when it is turned around", () => {
    expect(isPointInRectangle({ left: 30, top: 20, right: 10, bottom: 40 }, { x: 20, y: 30 })).toBe(false);
    expect(isPointInRectangle({ left: 10, top: 40, right: 30, bottom: 20 }, { x: 20, y: 30 })).toBe(false);
  });

  it("should hold no point when it has no width or no height", () => {
    expect(isPointInRectangle({ left: 10, top: 20, right: 10, bottom: 40 }, { x: 10, y: 30 })).toBe(false);
    expect(isPointInRectangle({ left: 10, top: 20, right: 30, bottom: 20 }, { x: 20, y: 20 })).toBe(false);
  });

  it("should hold points off the screen like any other", () => {
    expect(isPointInRectangle({ left: -30, top: -40, right: -10, bottom: -20 }, { x: -30, y: -40 })).toBe(true);
    expect(isPointInRectangle({ left: -30, top: -40, right: -10, bottom: -20 }, { x: -10, y: -20 })).toBe(false);
  });
});

describe("a span", () => {
  it("should be no rectangle until one is added", () => {
    expect(toSpanRectangle(createSpan())).toBeNull();
  });

  it("should be the smallest rectangle around what was added, whichever way each is turned", () => {
    const span = createSpan();

    growSpan(span, 10, 40, 30, 20);

    expect(toSpanRectangle(span)).toEqual({ left: 10, top: 20, right: 30, bottom: 40 });

    growSpan(span, 50, 25, 25, 70);

    expect(toSpanRectangle(span)).toEqual({ left: 10, top: 20, right: 50, bottom: 70 });
  });

  it("should count a rectangle with no size, and one that lies as far off as a number goes", () => {
    const span = createSpan();

    growSpan(span, 5, 6, 5, 6);

    expect(toSpanRectangle(span)).toEqual({ left: 5, top: 6, right: 5, bottom: 6 });

    const far = createSpan();

    growSpan(far, Infinity, 0, Infinity, 1);

    expect(toSpanRectangle(far)).toEqual({ left: Infinity, top: 0, right: Infinity, bottom: 1 });
  });
});
