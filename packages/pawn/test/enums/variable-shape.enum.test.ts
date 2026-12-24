import { describe, expect, it } from "vitest";

import { EVariableShape } from "../../src/enums/variable-shape.enum.ts";



describe("the variable shapes", () => {
  it("should be the two shapes TextDraws are kept in", () => {
    expect(Object.values(EVariableShape)).toEqual(["named", "array"]);
  });
});
