import { describe, expect, it } from "vitest";

import * as catalog from "../src/index.ts";



describe("the catalog", () => {
  it("should export its constants, and nothing else", () => {
    expect(Object.keys(catalog).sort()).toEqual([
      "VEHICLE_COLORS",
    ]);
  });
});
