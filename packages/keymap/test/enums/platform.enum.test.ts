import { describe, expect, it } from "vitest";

import { EPlatform } from "../../src/enums/platform.enum.ts";



describe("the platforms", () => {
  it("should tell Apple's platforms from the others", () => {
    expect(EPlatform).toEqual({ APPLE: 0, OTHER: 1 });
  });
});
