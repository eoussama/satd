import { ESpriteLibrary } from "@satd/model";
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

  it("should be the libraries the model knows the client's own by, each with a source of its own", () => {
    expect([...SPRITE_LIBRARIES.keys()]).toEqual(Object.values(ESpriteLibrary));
    expect(new Set(SPRITE_LIBRARIES.values()).size).toBe(SPRITE_LIBRARIES.size);
    expect([...SPRITE_LIBRARIES.values()]).not.toContain(ESpriteSource.FILE);
  });
});
