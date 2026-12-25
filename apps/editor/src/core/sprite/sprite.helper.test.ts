import { describe, expect, it } from "vitest";

import { findSpriteLibrary, isSpriteText, keyTextures, matchesLibrary, matchesSprite, toSpriteQuery, toSpriteText } from "./sprite.helper.ts";



const LIBRARIES = [{ name: "hud", path: "models/hud.txd", size: 10 }, { name: "LD_BEAT", path: "models/txd/LD_BEAT.txd", size: 20 }];
const LISTING = { textures: [{ name: "chit", width: 32, height: 32, hasAlpha: true }, { name: "cring", width: 64, height: 64, hasAlpha: true }], problems: [] };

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

  describe("a library that is searched for", () => {
    it("should be listed when nothing is searched for, whether its textures are known or not", () => {
      expect(matchesLibrary("LD_BEAT", undefined, "")).toBe(true);
    });

    it("should be listed by its name before its textures are known", () => {
      expect(matchesLibrary("LD_BEAT", undefined, "beat")).toBe(true);
      expect(matchesLibrary("LD_BEAT", undefined, "chit")).toBe(false);
    });

    it("should be listed by a texture of its own once they are known", () => {
      expect(matchesLibrary("LD_BEAT", LISTING, "cring")).toBe(true);
      expect(matchesLibrary("LD_BEAT", LISTING, "radar")).toBe(false);
    });
  });

  describe("the library a text names", () => {
    it("should be found among the ones the game has, whatever its letter case", () => {
      expect(findSpriteLibrary("ld_beat:chit", LIBRARIES)).toBe("LD_BEAT");
      expect(findSpriteLibrary("HUD:radardisc", LIBRARIES)).toBe("hud");
    });

    it("should be none for a text with no colon, and for a library the game does not have", () => {
      expect(findSpriteLibrary("chit", LIBRARIES)).toBeNull();
      expect(findSpriteLibrary("ld_none:chit", LIBRARIES)).toBeNull();
    });
  });

  it("should name a texture whatever its letter case, and no other", () => {
    expect(isSpriteText("ld_beat:CHIT", "LD_BEAT", "chit")).toBe(true);
    expect(isSpriteText("ld_beat:cring", "LD_BEAT", "chit")).toBe(false);
  });

  it("should tell two textures of one name in a library apart by which one of that name each is", () => {
    const [chit, cring] = LISTING.textures;
    const keyed = keyTextures([chit!, cring!, chit!, chit!]);

    expect(keyed.map(([key]) => key)).toEqual(["chit", "cring", "chit:1", "chit:2"]);
    expect(keyed.map(([, texture]) => texture)).toEqual([chit, cring, chit, chit]);
  });
});
