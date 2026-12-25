import { describe, expect, it } from "vitest";

import { EAnimationKeyKind } from "../../src/enums/animation-key-kind.enum.ts";



describe("the kinds of key of an animation file", () => {
  it("should number each as the file does", () => {
    expect(EAnimationKeyKind).toEqual({ ROTATION: 1, ROTATION_POSITION: 2, PACKED_ROTATION: 3, PACKED_ROTATION_POSITION: 4 });
  });
});
