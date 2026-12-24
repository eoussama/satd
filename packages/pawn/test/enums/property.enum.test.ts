import { describe, expect, it } from "vitest";

import { EPawnProperty } from "../../src/enums/property.enum.ts";



describe("the properties", () => {
  it("should be one for each of the 15 setters", () => {
    expect(Object.values(EPawnProperty)).toHaveLength(15);
    expect(new Set(Object.values(EPawnProperty)).size).toBe(15);
  });
});
