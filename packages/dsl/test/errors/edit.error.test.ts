import { describe, expect, it } from "vitest";

import { ESheetEditErrorCode } from "../../src/enums/edit-error-code.enum.ts";
import { SheetEditError } from "../../src/errors/edit.error.ts";



describe("the edit error", () => {
  it("should be an error named after itself", () => {
    const error = new SheetEditError(ESheetEditErrorCode.UNKNOWN_TEXTDRAW, 0, "The sheet has no TextDraw with the id \"title\".");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("SheetEditError");
  });

  it("should keep its code, the place of its edit and its message", () => {
    const error = new SheetEditError(ESheetEditErrorCode.DUPLICATE_ID, 3, "The sheet already has a TextDraw with the id \"title\".");

    expect(error.code).toBe("duplicate-id");
    expect(error.index).toBe(3);
    expect(error.message).toBe("The sheet already has a TextDraw with the id \"title\".");
  });
});
