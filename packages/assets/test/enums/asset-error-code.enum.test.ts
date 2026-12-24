import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";



describe("the asset error codes", () => {
  it("should name each code after its key, in lower case with hyphens", () => {
    for (const [key, code] of Object.entries(EAssetErrorCode)) {
      expect(code).toBe(key.toLowerCase().replaceAll("_", "-"));
    }
  });
});
