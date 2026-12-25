import { describe, expect, it } from "vitest";

import { ETokenKind } from "../../src/enums/token-kind.enum.ts";



describe("the kinds of token", () => {
  it("should be the five things a token can do", () => {
    expect(ETokenKind).toEqual({ COLOR: 0, LIGHTER: 1, NEW_LINE: 2, BUTTON: 3, SKIPPED: 4 });
  });
});
