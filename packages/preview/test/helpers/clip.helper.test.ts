import { describe, expect, it } from "vitest";

import { clipTriangle } from "../../src/helpers/clip.helper.ts";
import { buildVertex } from "../builders/target.builder.ts";



describe("clipTriangle", () => {
  it("should keep a triangle that lies between the two planes as it is", () => {
    const triangle = [buildVertex(0, 0, { depth: 0 }), buildVertex(8, 0, { depth: 1 }), buildVertex(0, 8)];

    expect(clipTriangle(triangle)).toEqual(triangle);
  });

  it("should drop a triangle that lies behind the near plane", () => {
    expect(clipTriangle([buildVertex(0, 0, { depth: -1 }), buildVertex(8, 0, { depth: -2 }), buildVertex(0, 8, { depth: -0.5 })])).toEqual([]);
  });

  it("should drop a triangle that lies beyond the far plane", () => {
    expect(clipTriangle([buildVertex(0, 0, { depth: 1.5 }), buildVertex(8, 0, { depth: 2 }), buildVertex(0, 8, { depth: 1.01 })])).toEqual([]);
  });

  it("should cut off a corner that lies behind the near plane, and take each value as far along the edge as the cut is", () => {
    const behind = { x: 0, y: 0, z: -1, w: 1, red: 0, green: 0, blue: 0, alpha: 255, u: 0, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 };
    const ahead = { x: 4, y: 2, z: 1, w: 3, red: 255, green: 100, blue: 50, alpha: 255, u: 1, v: 0.5, shine: 60, reflectionU: 2, reflectionV: 4, reflectionW: 1 };
    const beside = { x: -4, y: 2, z: 1, w: 3, red: 255, green: 100, blue: 50, alpha: 255, u: 1, v: 0.5, shine: 60, reflectionU: 2, reflectionV: 4, reflectionW: 1 };

    expect(clipTriangle([behind, ahead, beside])).toEqual([
      { x: -2, y: 1, z: 0, w: 2, red: 127.5, green: 50, blue: 25, alpha: 255, u: 0.5, v: 0.25, shine: 30, reflectionU: 1, reflectionV: 2, reflectionW: 0.5 },
      { x: 2, y: 1, z: 0, w: 2, red: 127.5, green: 50, blue: 25, alpha: 255, u: 0.5, v: 0.25, shine: 30, reflectionU: 1, reflectionV: 2, reflectionW: 0.5 },
      ahead,
      beside,
    ]);
  });

  it("should cut off what lies beyond the far plane", () => {
    const near = { x: 0, y: 0, z: 0, w: 2, red: 0, green: 0, blue: 0, alpha: 0, u: 0, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 };
    const far = { x: 8, y: 0, z: 6, w: 4, red: 200, green: 0, blue: 0, alpha: 0, u: 1, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 };
    const side = { x: 0, y: 8, z: 0, w: 2, red: 0, green: 0, blue: 0, alpha: 0, u: 0, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 };

    // What is left inside the far plane goes from 2 at either near corner to -2 at the far one: an edge crosses halfway.
    expect(clipTriangle([near, far, side])).toEqual([
      near,
      { x: 4, y: 0, z: 3, w: 3, red: 100, green: 0, blue: 0, alpha: 0, u: 0.5, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 },
      { x: 4, y: 4, z: 3, w: 3, red: 100, green: 0, blue: 0, alpha: 0, u: 0.5, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 },
      side,
    ]);
  });

  it("should drop a triangle with a corner whose place is not a number", () => {
    expect(clipTriangle([buildVertex(0, 0), buildVertex(8, 0, { depth: Number.NaN }), buildVertex(0, 8)])).toEqual([]);
    expect(clipTriangle([buildVertex(0, 0, { w: Number.POSITIVE_INFINITY }), buildVertex(8, 0), buildVertex(0, 8)])).toEqual([]);
  });
});
