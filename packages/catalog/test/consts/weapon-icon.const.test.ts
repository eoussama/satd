import { MAX_SPRITE_LIBRARY_LENGTH } from "@satd/model";
import { describe, expect, it } from "vitest";

import { WEAPON_ICONS } from "../../src/consts/weapon-icon.const.ts";
import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";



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
