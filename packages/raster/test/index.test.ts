import type { ISurface, TRasterErrorCode } from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as raster from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the raster", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(raster).sort()).toEqual([
      "BYTES_PER_PIXEL",
      "ERasterErrorCode",
      "MAX_SURFACE_SIZE",
      "RasterError",
      "checkSurface",
      "createSurface",
    ]);
  });

  it("should export its types", () => {
    expectType<ISurface>();
    expectType<TRasterErrorCode>();
  });
});
