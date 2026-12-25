import type { ISpriteLibrary } from "../../src/types/sprite-library.type.ts";

import { MAX_SPRITE_LIBRARY_LENGTH } from "@satd/model";
import { describe, expect, it } from "vitest";

import { SPRITE_LIBRARIES, WEAPON_ICONS } from "../../src/consts/sprite.const.ts";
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

  it("should name the picture of each splash screen after its library, where the documentation slips", () => {
    expect(find("splash1")?.textures).toEqual(["splash1"]);
    expect(find("splash2")?.textures).toEqual(["splash2"]);
  });
});

describe("the weapon icons", () => {
  it("should be 46 libraries of one texture", () => {
    expect(WEAPON_ICONS).toHaveLength(46);
    expect(WEAPON_ICONS.every(library => library.source === ESpriteSource.WEAPON && library.textures.length === 1)).toBe(true);
    expect(WEAPON_ICONS.find(library => library.name === "m4")?.textures).toEqual(["M4icon"]);
  });

  it("should hold two libraries whose names are too long for the client to find", () => {
    expect(WEAPON_ICONS.filter(library => library.name.length > MAX_SPRITE_LIBRARY_LENGTH).map(library => library.name)).toEqual(["brassknuckle", "desert_eagle"]);
  });
});
