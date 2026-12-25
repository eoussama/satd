import { describe, expect, it } from "vitest";

import { IDENTITY_MATRIX } from "../../src/consts/matrix.const.ts";



describe("the identity matrix", () => {
  it("should point each axis along itself and keep the origin where it is", () => {
    expect(IDENTITY_MATRIX).toEqual({
      right: { x: 1, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      at: { x: 0, y: 0, z: 1 },
      position: { x: 0, y: 0, z: 0 },
    });
  });
});
