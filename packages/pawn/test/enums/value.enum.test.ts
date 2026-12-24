import { describe, expect, it } from "vitest";

import { EPawnValue } from "../../src/enums/value.enum.ts";



describe("the kinds of values", () => {
  it("should be the three things an expression comes to", () => {
    expect(Object.values(EPawnValue)).toEqual(["cell", "float", "string"]);
  });
});
