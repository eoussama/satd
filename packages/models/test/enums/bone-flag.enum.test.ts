import { describe, expect, it } from "vitest";

import { EBoneFlag } from "../../src/enums/bone-flag.enum.ts";



describe("the flags of a bone", () => {
  it("should tell a bone with no children from one with a brother that comes later", () => {
    expect(EBoneFlag).toEqual({ NO_CHILDREN: 1, HAS_SIBLING: 2 });
  });

  it("should hold bits that can be set together", () => {
    expect(EBoneFlag.NO_CHILDREN & EBoneFlag.HAS_SIBLING).toBe(0);
  });
});
