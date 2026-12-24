import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";



describe("the axes", () => {
  it("should be named after the fields that hold a place on them", () => {
    expect(EAxis).toEqual({ X: "x", Y: "y" });
  });

  it("should read where a point or a rectangle is on each of them", () => {
    const rect = { x: 10, y: 20, width: 30, height: 40 };

    expect(rect[EAxis.X]).toBe(10);
    expect(rect[EAxis.Y]).toBe(20);
  });
});
