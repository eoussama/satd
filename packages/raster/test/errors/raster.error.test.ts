import { describe, expect, it } from "vitest";

import { ERasterErrorCode } from "../../src/enums/raster-error-code.enum.ts";
import { RasterError } from "../../src/errors/raster.error.ts";



describe("the raster error", () => {
  it("should be an error named after itself", () => {
    const error = new RasterError(ERasterErrorCode.INVALID_SIZE, "A surface cannot be 0 by 0");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("RasterError");
  });

  it("should keep its code and its message", () => {
    const error = new RasterError(ERasterErrorCode.INVALID_PIXELS, "A surface of 2 by 2 takes 16 bytes, and 15 are there");

    expect(error.code).toBe("invalid-pixels");
    expect(error.message).toBe("A surface of 2 by 2 takes 16 bytes, and 15 are there");
  });
});
