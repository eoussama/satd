import { describe, expect, it } from "vitest";

import { ESheetEditErrorCode } from "../../src/enums/edit-error-code.enum.ts";



describe("the edit error codes", () => {
  it("should name the four things that can be wrong with an edit", () => {
    expect(Object.values(ESheetEditErrorCode)).toEqual(["unknown-textdraw", "duplicate-id", "index-out-of-range", "invalid-value"]);
  });
});
