import { describe, expect, it } from "vitest";

import { ESheetEffectKind } from "../../src/enums/effect-kind.enum.ts";



describe("the effect kinds", () => {
  it("should tell a value that left its name from a declaration nobody asked for", () => {
    expect(ESheetEffectKind).toEqual({ DETACHED: "detached", ADJUSTED: "adjusted" });
  });
});
