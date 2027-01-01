import type { ISpriteLibrary } from "../../src/types/sprite-library.type.ts";

import { describe, expect, it } from "vitest";

import { SPRITE_LIBRARIES } from "../../src/consts/sprite.const.ts";
import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";



/**
 * @description
 * Find a library of the catalog by its name
 *
 * @param name - The name
 * @returns The library, or nothing when the catalog has none of the name
 */
function find(name: string): ISpriteLibrary | undefined {
  return SPRITE_LIBRARIES.find(library => library.name === name);
}

describe("the sprite libraries", () => {
  it("should each be listed once, in the order of their names", () => {
    const names = SPRITE_LIBRARIES.map(library => library.name.toLowerCase());

    expect(names).toEqual(Array.from(new Set(names)).sort());
    expect(names).toHaveLength(36);
  });

  it("should each have textures, none of them twice without regard to case", () => {
    for (const { textures } of SPRITE_LIBRARIES) {
      expect(textures.length).toBeGreaterThan(0);
      expect(new Set(textures.map(texture => texture.toUpperCase())).size).toBe(textures.length);
    }
  });

  it("should tell the dictionaries the game keeps, and the one of SA-MP, from the files", () => {
    expect(SPRITE_LIBRARIES.filter(library => library.source === ESpriteSource.GAME).map(library => library.name)).toEqual(["fonts", "hud", "particle"]);
    expect(SPRITE_LIBRARIES.filter(library => library.source === ESpriteSource.SAMP).map(library => library.name)).toEqual(["samaps"]);
  });

  it("should have the plain white rectangle everyone uses, which the documentation leaves out", () => {
    expect(find("LD_SPAC")?.textures).toContain("white");
  });

  it("should have all the files have where the documentation has a part of it, such as every card of a pack", () => {
    const cards = Array.from({ length: 13 }, (_, index) => ["c", "d", "h", "s"].map(suit => `cd${index + 1}${suit}`)).flat();

    expect(find("LD_POKE")?.textures).toEqual(expect.arrayContaining([...cards, "cdback"]));
    expect(["LD_BUM", "LD_DRV", "LD_DUAL", "LD_GRAV", "LD_NONE", "LD_OTB", "LD_PLAN", "LD_POKE", "LD_SHTR"].map(name => find(name)?.textures.length)).toEqual([3, 16, 17, 22, 24, 57, 4, 61, 33]);
  });

  it("should name the picture of each splash screen after its library, where the documentation slips", () => {
    expect(find("splash1")?.textures).toEqual(["splash1"]);
    expect(find("splash2")?.textures).toEqual(["splash2"]);
  });
});
