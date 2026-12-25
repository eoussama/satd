import { describe, expect, it } from "vitest";

import { isSpriteText, keySprites, matchesSprite, toSpriteQuery, toSpriteText } from "./sprite.helper.ts";



describe("the text of a sprite", () => {
  it("should be the library, a colon and the texture", () => {
    expect(toSpriteText("LD_BEAT", "chit")).toBe("LD_BEAT:chit");
  });

  it("should be searched for in lowercase, without the spaces around what was typed", () => {
    expect(toSpriteQuery("  LD_Beat ")).toBe("ld_beat");
    expect(toSpriteQuery("   ")).toBe("");
  });

  describe("a texture that is searched for", () => {
    it("should match when nothing is searched for", () => {
      expect(matchesSprite("LD_BEAT", "chit", "")).toBe(true);
    });

    it("should match by the name of its library, by its own name, and by both around the colon", () => {
      expect(matchesSprite("LD_BEAT", "chit", "ld_b")).toBe(true);
      expect(matchesSprite("LD_BEAT", "chit", "chi")).toBe(true);
      expect(matchesSprite("LD_BEAT", "chit", "beat:ch")).toBe(true);
    });

    it("should not match what its text does not hold", () => {
      expect(matchesSprite("LD_BEAT", "chit", "radar")).toBe(false);
      expect(matchesSprite("LD_BEAT", "chit", "hud:chit")).toBe(false);
    });
  });

  it("should name a texture whatever its letter case, and no other", () => {
    expect(isSpriteText("ld_beat:CHIT", "LD_BEAT", "chit")).toBe(true);
    expect(isSpriteText("ld_beat:cring", "LD_BEAT", "chit")).toBe(false);
  });

  it("should tell two textures of one name in a library apart by which one of that name each is, and those of two libraries by the library", () => {
    const [first, second] = [{ name: "map", width: 1, height: 1, hasAlpha: false }, { name: "map", width: 2, height: 2, hasAlpha: false }];

    expect(keySprites([["samaps", first], ["samaps", second], ["hud", first]])).toEqual([["samaps:map", "samaps", first], ["samaps:map:1", "samaps", second], ["hud:map", "hud", first]]);
  });
});
