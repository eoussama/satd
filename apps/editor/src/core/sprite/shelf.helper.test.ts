import type { ILibraryListing } from "../types/game.type.ts";

import { WEAPON_ICONS } from "@satd/catalog";
import { describe, expect, it } from "vitest";

import { createCustom } from "../../test/custom.ts";
import { buildSpriteShelves, findSpriteShelf, listSprites, WEAPON_SHELF } from "./shelf.helper.ts";



const LIBRARIES = [{ name: "hud", path: "models/hud.txd", size: 10 }, { name: "LD_BEAT", path: "models/txd/LD_BEAT.txd", size: 20 }];
const SHELVES = buildSpriteShelves(LIBRARIES, [createCustom(-2000)]);

/**
 * @description
 * Make what a library holds
 *
 * @param names - The names of its textures
 * @returns The library as it was read
 */
function listing(...names: ReadonlyArray<string>): ILibraryListing {
  return { textures: names.map(name => ({ name, width: 32, height: 32, hasAlpha: true })), problems: [] };
}

const LISTINGS = new Map([["LD_BEAT", listing("chit", "cring")], ["colt45", listing("gun_body", "COLT45icon")], ["mdl-2000", listing("logo")]]);

/**
 * @description
 * Look for textures on a shelf
 *
 * @param id - The shelf
 * @param query - What is searched for
 * @returns The texts of the textures that are found
 */
function find(id: string, query: string): Array<string> {
  return listSprites(SHELVES.find(shelf => shelf.id === id)!, LISTINGS, query).map(([library, texture]) => `${library}:${texture.name}`);
}

describe("what there is to pick a sprite from", () => {
  it("should be the custom models of the project, the weapon icons and the libraries of the game, in this order", () => {
    expect(SHELVES.map(shelf => shelf.title)).toEqual(["mdl-2000", "Weapon icons", "hud", "LD_BEAT"]);
  });

  it("should be the custom models alone without a game, and nothing without either", () => {
    expect(buildSpriteShelves([], [createCustom(20001)]).map(shelf => shelf.title)).toEqual(["mdl20001"]);
    expect(buildSpriteShelves([], [])).toEqual([]);
  });

  it("should leave out the icons of the weapons whose library the game cannot find", () => {
    const left = WEAPON_ICONS.map(library => library.name).filter(name => !WEAPON_SHELF.libraries.includes(name));

    expect(left).toEqual(["brassknuckle", "desert_eagle"]);
  });

  it("should open on the shelf of the texture a text names, whatever its letter case", () => {
    expect(findSpriteShelf("ld_beat:chit", SHELVES)).toBe("LD_BEAT");
    expect(findSpriteShelf("Colt45:x", SHELVES)).toBe(WEAPON_SHELF.id);
    expect(findSpriteShelf("mdl-2000:logo", SHELVES)).toBe("mdl-2000");
    expect(findSpriteShelf("LD_NONE:chit", SHELVES)).toBeNull();
    expect(findSpriteShelf("chit", SHELVES)).toBeNull();
  });

  it("should show the icon alone of what the dictionary of a weapon holds", () => {
    expect(find(WEAPON_SHELF.id, "")).toEqual(["colt45:COLT45icon"]);
  });

  it("should find a texture by its own name, and all of a shelf by the title of the shelf", () => {
    expect(find("LD_BEAT", "crin")).toEqual(["LD_BEAT:cring"]);
    expect(find("LD_BEAT", "ld_b")).toEqual(["LD_BEAT:chit", "LD_BEAT:cring"]);
    expect(find(WEAPON_SHELF.id, "weapon")).toEqual(["colt45:COLT45icon"]);
    expect(find(WEAPON_SHELF.id, "ak47")).toEqual([]);
  });
});
