import { describe, expect, it } from "vitest";

import { getListWindow, getRevealScroll } from "./window.helper.ts";



describe("the rows of a long list to render", () => {
  it("should be the rows in view and a few on either side", () => {
    expect(getListWindow(280, 280, 28, 2304, 4)).toEqual({ start: 6, end: 24 });
  });

  it("should start at the first row at the top of the list", () => {
    expect(getListWindow(0, 280, 28, 2304, 4)).toEqual({ start: 0, end: 14 });
  });

  it("should end at the last row at the bottom of the list", () => {
    expect(getListWindow(2304 * 28 - 280, 280, 28, 2304, 4)).toEqual({ start: 2290, end: 2304 });
  });

  it("should count a row that is partly in view", () => {
    expect(getListWindow(14, 28, 28, 100, 0)).toEqual({ start: 0, end: 2 });
  });

  it("should be every row of a list shorter than the view", () => {
    expect(getListWindow(0, 280, 28, 3, 4)).toEqual({ start: 0, end: 3 });
  });

  it("should be the rows beyond the view alone for a view with no height, and none for no rows", () => {
    expect(getListWindow(0, 0, 28, 100, 4)).toEqual({ start: 0, end: 4 });
    expect(getListWindow(0, 280, 28, 0, 4)).toEqual({ start: 0, end: 0 });
  });

  it("should never hold as many rows as the list has, however long the list", () => {
    const { start, end } = getListWindow(30000, 600, 28, 2304, 8);

    expect(end - start).toBeLessThan(40);
  });

  it("should stay in the list when it is scrolled past its end", () => {
    expect(getListWindow(99999, 280, 28, 10, 4)).toEqual({ start: 10, end: 10 });
  });
});

describe("the scroll that brings a row into view", () => {
  it("should not move for a row that is in view", () => {
    expect(getRevealScroll(100, 280, 28, 5)).toBe(100);
  });

  it("should bring a row over the view to its top", () => {
    expect(getRevealScroll(100, 280, 28, 2)).toBe(56);
  });

  it("should bring a row under the view to its bottom", () => {
    expect(getRevealScroll(100, 280, 28, 20)).toBe(21 * 28 - 280);
  });

  it("should bring a row that is cut at an edge fully in", () => {
    expect(getRevealScroll(100, 280, 28, 3)).toBe(84);
    expect(getRevealScroll(100, 280, 28, 13)).toBe(14 * 28 - 280);
  });

  it("should not move a list that has no height, which has not been laid out", () => {
    expect(getRevealScroll(0, 0, 28, 20)).toBe(0);
    expect(getRevealScroll(100, 0, 28, 1)).toBe(100);
  });
});
