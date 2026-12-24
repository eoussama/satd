import { describe, expect, it } from "vitest";

import { EPawnType } from "../../src/enums/type.enum.ts";



describe("the types", () => {
  it("should be the seven things a parameter takes", () => {
    expect(Object.values(EPawnType)).toEqual(["float", "integer", "boolean", "color", "font", "alignment", "string"]);
  });
});
