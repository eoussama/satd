import { describe, expect, it } from "vitest";

import { EReflection } from "../../src/enums/reflection.enum.ts";



describe("the kinds of reflection", () => {
  it("should be one that is added and one that is blended", () => {
    expect(EReflection).toEqual({ ADDED: "added", BLENDED: "blended" });
  });
});
