import { describe, expect, it } from "vitest";

import { ESheetValueKind } from "../../src/enums/value-kind.enum.ts";



describe("the value kinds", () => {
  it("should be the seven ways a value is written", () => {
    expect(Object.values(ESheetValueKind)).toEqual(["number", "color", "text", "word", "variable", "arithmetic", "invalid"]);
  });
});
