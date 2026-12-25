import { describe, expect, it } from "vitest";

import { getShared, isMixed, MIXED } from "./mixed.helper.ts";



describe("the value several things share", () => {
  it("should be the value of one thing", () => {
    expect(getShared([{ x: 5 }], item => item.x)).toBe(5);
  });

  it("should be the value they all have", () => {
    expect(getShared([{ x: 5 }, { x: 5 }, { x: 5 }], item => item.x)).toBe(5);
    expect(getShared([{ on: false }, { on: false }], item => item.on)).toBe(false);
    expect(getShared([{ text: "" }, { text: "" }], item => item.text)).toBe("");
  });

  it("should be mixed as soon as one differs", () => {
    expect(getShared([{ x: 5 }, { x: 5 }, { x: 6 }], item => item.x)).toBe(MIXED);
    expect(getShared([{ on: true }, { on: false }], item => item.on)).toBe(MIXED);
  });

  it("should tell zero from a value that is not there, and from minus zero", () => {
    expect(getShared([{ x: 0 }, { x: 0 }], item => item.x)).toBe(0);
    expect(getShared([{ x: 0 }, { x: -0 }], item => item.x)).toBe(MIXED);
  });

  it("should take values that are not numbers as the same", () => {
    expect(getShared([{ x: Number.NaN }, { x: Number.NaN }], item => item.x)).toBeNaN();
  });

  it("should be mixed for no things at all", () => {
    expect(getShared([], (item: { x: number }) => item.x)).toBe(MIXED);
  });

  it("should tell the mark of values that differ from a value", () => {
    expect(isMixed(MIXED)).toBe(true);
    expect(isMixed(0)).toBe(false);
    expect(isMixed("")).toBe(false);
    expect(isMixed(false)).toBe(false);
  });
});
