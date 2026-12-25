import { describe, expect, it } from "vitest";

import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";



describe("the sources of a sprite", () => {
  it("should be the client's own three dictionaries and every other file", () => {
    expect(ESpriteSource).toEqual({ HUD: 0, SAMAPS: 1, VEHICLE_PREVIEW: 2, FILE: 3 });
  });
});
