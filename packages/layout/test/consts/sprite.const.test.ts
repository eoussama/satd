import { describe, expect, it } from "vitest";

import { SPRITE_LIBRARIES } from "../../src/consts/sprite.const.ts";
import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";



describe("the libraries the client knows by name", () => {
  it("should be hud, samaps and vehicleprev, in small letters", () => {
    expect([...SPRITE_LIBRARIES]).toEqual([
      ["hud", ESpriteSource.HUD],
      ["samaps", ESpriteSource.SAMAPS],
      ["vehicleprev", ESpriteSource.VEHICLE_PREVIEW],
    ]);
  });
});
