import { describe, expect, it } from "vitest";

import { ESheetEditErrorCode } from "../../src/enums/edit-error-code.enum.ts";



describe("the edit error codes", () => {
  it("should name the six things that can be wrong with an edit", () => {
    expect(Object.values(ESheetEditErrorCode)).toEqual(["unknown-textdraw", "unknown-group", "duplicate-id", "index-out-of-range", "cannot-group", "invalid-value"]);
  });
});
