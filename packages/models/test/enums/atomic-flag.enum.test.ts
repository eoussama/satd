import { describe, expect, it } from "vitest";

import { EAtomicFlag } from "../../src/enums/atomic-flag.enum.ts";



describe("the flags of an atomic", () => {
  it("should give each flag the bit RenderWare gives it", () => {
    expect(EAtomicFlag).toEqual({ COLLISION_TEST: 0x01, RENDER: 0x04 });
  });

  it("should make up the two sets of flags the game's models have: 5 and 4", () => {
    expect(EAtomicFlag.COLLISION_TEST | EAtomicFlag.RENDER).toBe(5);
    expect(EAtomicFlag.RENDER).toBe(4);
  });
});
