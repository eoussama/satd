import { ESpriteSource } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { toSpriteKey } from "../../src/helpers/texture.helper.ts";



describe("toSpriteKey", () => {
  it("should join the library and the texture with a colon, as the text of a sprite writes them", () => {
    expect(toSpriteKey({ library: "hud", texture: "radardisc", dictionary: "hud", source: ESpriteSource.HUD })).toBe("hud:radardisc");
  });

  it("should keep the name as it is written, with its case and its further colons", () => {
    expect(toSpriteKey({ library: "LD_SPAC", texture: "white", dictionary: "LD_SPAC", source: ESpriteSource.FILE })).toBe("LD_SPAC:white");
    expect(toSpriteKey({ library: "a", texture: "b:c", dictionary: "a", source: ESpriteSource.FILE })).toBe("a:b:c");
  });

  it("should go by the whole name of a library, not by the 10 characters the game looks its dictionary up by", () => {
    expect(toSpriteKey({ library: "brassknuckle", texture: "icon", dictionary: "brassknuck", source: ESpriteSource.FILE })).toBe("brassknuckle:icon");
  });
});
