import { describe, expect, it } from "vitest";

import { ESheetStatementKind } from "../../src/enums/statement-kind.enum.ts";



describe("the statement kinds", () => {
  it("should be the six statements a sheet is made of", () => {
    expect(Object.values(ESheetStatementKind)).toEqual(["name", "definition", "palette", "group", "rule", "declaration"]);
  });
});
