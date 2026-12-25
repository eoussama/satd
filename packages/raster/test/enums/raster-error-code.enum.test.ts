import { describe, expect, it } from "vitest";

import { ERasterErrorCode } from "../../src/enums/raster-error-code.enum.ts";



describe("the raster error codes", () => {
  it("should name what can be wrong with a surface", () => {
    expect(ERasterErrorCode).toEqual({
      INVALID_SIZE: "invalid-size",
      INVALID_PIXELS: "invalid-pixels",
      INVALID_SCALE: "invalid-scale",
      INVALID_PLACE: "invalid-place",
    });
  });
});
