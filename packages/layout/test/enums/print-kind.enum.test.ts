import { describe, expect, it } from "vitest";

import { EPrintKind } from "../../src/enums/print-kind.enum.ts";



describe("the kinds of print", () => {
  it("should tell the two kinds of copy from the line itself", () => {
    expect(EPrintKind).toEqual({ SHADOW: 0, OUTLINE: 1, LINE: 2 });
  });
});
