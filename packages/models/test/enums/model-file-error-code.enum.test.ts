import { EAssetErrorCode } from "@satd/assets";
import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";



describe("the codes of what can be wrong with a file of models", () => {
  it("should name each problem after what the file lacks", () => {
    expect(EModelFileErrorCode).toEqual({
      TRUNCATED: "truncated",
      OVERRUN: "overrun",
      MISSING_CHUNK: "missing-chunk",
      UNSUPPORTED_VERSION: "unsupported-version",
      INVALID_COUNT: "invalid-count",
      INVALID_INDEX: "invalid-index",
      UNSUPPORTED_GEOMETRY: "unsupported-geometry",
      NOT_AN_ARCHIVE: "not-an-archive",
      NOT_ANIMATIONS: "not-animations",
      READ_FAILED: "read-failed",
    });
  });

  it("should give the problems of a chunk the codes a texture dictionary has for them", () => {
    expect(EModelFileErrorCode).toMatchObject({
      TRUNCATED: EAssetErrorCode.TRUNCATED,
      OVERRUN: EAssetErrorCode.OVERRUN,
      MISSING_CHUNK: EAssetErrorCode.MISSING_CHUNK,
      UNSUPPORTED_VERSION: EAssetErrorCode.UNSUPPORTED_VERSION,
    });
  });

  it("should give no two problems the same code", () => {
    const codes = Object.values(EModelFileErrorCode);

    expect(new Set(codes).size).toBe(codes.length);
  });
});
