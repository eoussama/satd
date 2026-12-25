import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { toFrameMatrices } from "../../src/helpers/frame.helper.ts";
import { toRotationMatrix, transformPoint } from "../../src/helpers/matrix.helper.ts";
import { moveTo, toList } from "../builders/matrix.builder.ts";



describe("toFrameMatrices", () => {
  it("should leave a frame with no parent where its own matrix puts it", () => {
    expect(toFrameMatrices([moveTo(1, 2, 3)], [null])).toEqual([moveTo(1, 2, 3)]);
  });

  it("should combine the matrix of a frame with those of the frames above it, its own first", () => {
    const matrices = toFrameMatrices([moveTo(0, 0, 10), toRotationMatrix(EAxis.Z, 90), moveTo(1, 0, 0)], [null, 0, 1]);

    // The origin of the third frame is at (1, 0, 0) in the second, which turns it to (0, 1, 0), and the first lifts it by 10.
    expect(toList(transformPoint({ x: 0, y: 0, z: 0 }, matrices[2] ?? moveTo(0, 0, 0)))).toEqual([0, 1, 10]);
  });

  it("should place two frames under one parent apart", () => {
    const matrices = toFrameMatrices([moveTo(5, 0, 0), moveTo(0, 1, 0), moveTo(0, 0, 1)], [null, 0, 0]);

    expect(matrices[1]).toEqual(moveTo(5, 1, 0));
    expect(matrices[2]).toEqual(moveTo(5, 0, 1));
  });

  it("should take a frame whose parent does not come before it as having none", () => {
    expect(toFrameMatrices([moveTo(1, 0, 0), moveTo(0, 1, 0)], [1, 5])).toEqual([moveTo(1, 0, 0), moveTo(0, 1, 0)]);
    expect(toFrameMatrices([moveTo(1, 0, 0)], [0])).toEqual([moveTo(1, 0, 0)]);
  });

  it("should give nothing for no frame", () => {
    expect(toFrameMatrices([], [])).toEqual([]);
  });
});
