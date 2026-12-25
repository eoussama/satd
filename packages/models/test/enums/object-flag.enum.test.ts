import { describe, expect, it } from "vitest";

import { EObjectFlag } from "../../src/enums/object-flag.enum.ts";



describe("the flags of an object", () => {
  it("should give each flag the bit the game gives it", () => {
    expect(EObjectFlag).toEqual({
      DRAW_LAST: 0x4,
      ADDITIVE: 0x8,
      NO_DEPTH_WRITE: 0x40,
      DAMAGEABLE: 0x1000,
      NO_BACKFACE_CULLING: 0x200000,
    });
  });

  it("should hold one bit each", () => {
    expect(Object.values(EObjectFlag).every(flag => (flag & (flag - 1)) === 0)).toBe(true);
  });
});
