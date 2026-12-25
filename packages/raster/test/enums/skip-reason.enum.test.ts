import { describe, expect, it } from "vitest";

import { ESkipReason } from "../../src/enums/skip-reason.enum.ts";



describe("the skip reasons", () => {
  it("should tell a texture that is not there from one that cannot be read", () => {
    expect(ESkipReason).toEqual({
      MISSING_TEXTURE: "missing-texture",
      UNREADABLE_TEXTURE: "unreadable-texture",
    });
  });
});
