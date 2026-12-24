import { describe, expect, it } from "vitest";

import { ESeverity } from "../../src/enums/severity.enum.ts";



describe("the severities", () => {
  it("should number an error above a warning", () => {
    expect(ESeverity).toEqual({ WARNING: 0, ERROR: 1 });
    expect(ESeverity.ERROR).toBeGreaterThan(ESeverity.WARNING);
  });
});
