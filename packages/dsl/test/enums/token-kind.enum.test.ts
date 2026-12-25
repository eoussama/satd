import { describe, expect, it } from "vitest";

import { ESheetTokenKind } from "../../src/enums/token-kind.enum.ts";



describe("the token kinds", () => {
  it("should be the nine kinds of pieces a sheet is made of", () => {
    expect(Object.values(ESheetTokenKind)).toEqual(["word", "variable", "at-word", "number", "color", "text", "punctuation", "comment", "invalid"]);
  });
});
