import { describe, expect, it } from "vitest";

import { ESetterPolicy } from "../../src/enums/setter-policy.enum.ts";



describe("the setter policies", () => {
  it("should be the two ways to choose the setters that are written", () => {
    expect(Object.values(ESetterPolicy)).toEqual(["changed", "all"]);
  });
});
