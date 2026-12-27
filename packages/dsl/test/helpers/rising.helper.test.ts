import { describe, expect, it } from "vitest";

import { findRisingPlaces, findStayingPlaces } from "../../src/helpers/rising.helper.ts";



describe("findRisingPlaces", () => {
  it("should find the most of some places that go up", () => {
    expect(findRisingPlaces([])).toEqual(new Set());
    expect(findRisingPlaces([0, 1, 2])).toEqual(new Set([0, 1, 2]));
    expect(findRisingPlaces([2, 0, 1])).toEqual(new Set([1, 2]));
    expect(findRisingPlaces([1, -1, 3, 2, -1, 4]).size).toBe(3);
  });

  it("should leave out what has no place", () => {
    expect(findRisingPlaces([-1, -1])).toEqual(new Set());
    expect(findRisingPlaces([-1, 0, -1, 1])).toEqual(new Set([1, 3]));
  });
});

describe("findStayingPlaces", () => {
  it("should have what was moved go around the rest, though it takes more moves", () => {
    expect(findStayingPlaces([1, 0], new Set([0]))).toEqual(new Set([1]));
    expect(findStayingPlaces([1, 0], new Set([1]))).toEqual(new Set([0]));
    expect(findStayingPlaces([2, 3, 0, 1], new Set([2, 3]))).toEqual(new Set([0, 1]));
  });

  it("should leave what was moved and still stands between the same two", () => {
    expect(findStayingPlaces([0, 1, 2], new Set([1]))).toEqual(new Set([0, 1, 2]));
    expect(findStayingPlaces([0, 1, 2], new Set([0, 1, 2]))).toEqual(new Set([0, 1, 2]));
  });
});
