import { describe, expect, it } from "vitest";

import { ESheetPropertyKind } from "../../src/enums/property-kind.enum.ts";



describe("the property kinds", () => {
  it("should be the twelve things a property can take", () => {
    expect(Object.values(ESheetPropertyKind)).toEqual(["float", "number", "color", "text", "switch", "scope", "alignment", "font", "properties", "parts", "piece", "settings"]);
  });
});
