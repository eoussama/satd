import type { TNullable } from "@eoussama/core";
import type { ILibraryFile, ILibraryTexture } from "@satd/game";

import type { ICustomEntry } from "../types/custom.type.ts";
import type { ILibraryListing } from "../types/game.type.ts";
import type { ISpriteShelf } from "../types/sprite.type.ts";

import { WEAPON_ICONS } from "@satd/catalog";
import { t } from "@satd/language";
import { MAX_SPRITE_LIBRARY_LENGTH, splitSpriteText } from "@satd/model";
import { toCustomLibrary } from "../custom/entry.helper.ts";
import { matchesSprite, toSpriteText } from "./sprite.helper.ts";



/**
 * @description
 * The weapon icons, on one shelf: each is the one texture of interest in the dictionary of its weapon, and the archives
 * of the game hold those. The client looks a library up by the start of its name, which finds none of a longer one,
 * so the icons no sprite can show are left out.
 */
export const WEAPON_SHELF: ISpriteShelf = ((): ISpriteShelf => {
  const icons = WEAPON_ICONS.filter(library => library.name.length <= MAX_SPRITE_LIBRARY_LENGTH);

  return {
    id: "weapon-icons",
    title: t("sprite.shelf.weaponIcons"),
    libraries: icons.map(library => library.name),
    only: new Set(icons.flatMap(library => library.textures.map(texture => toSpriteText(library.name, texture).toLowerCase()))),
  };
})();

/**
 * @description
 * List what the sprite picker offers: the dictionaries of the custom models of the project, which are the user's own,
 * then the weapon icons, then the libraries of the game in the order it is given them
 *
 * @param libraries - The libraries the user's game has
 * @param customs - The custom models of the project
 * @returns The shelves
 */
export function buildSpriteShelves(libraries: ReadonlyArray<ILibraryFile>, customs: ReadonlyArray<ICustomEntry>): ReadonlyArray<ISpriteShelf> {
  const names = customs.map(custom => toCustomLibrary(custom.model));
  const toShelf = (name: string): ISpriteShelf => ({ id: name, title: name, libraries: [name], only: null });

  return [...names.map(toShelf), ...libraries.length > 0 ? [WEAPON_SHELF] : [], ...libraries.map(library => toShelf(library.name))];
}

/**
 * @description
 * Find the shelf the text of a sprite is on, whatever its letter case
 *
 * @param text - The text of the sprite
 * @param shelves - The shelves
 * @returns What tells the shelf from the others, or null if the text names a library of none
 */
export function findSpriteShelf(text: string, shelves: ReadonlyArray<ISpriteShelf>): TNullable<string> {
  const named = splitSpriteText(text)?.library.toLowerCase();

  return shelves.find(shelf => shelf.libraries.some(library => library.toLowerCase() === named))?.id ?? null;
}

/**
 * @description
 * List the textures of a shelf that are what is searched for, as far as its libraries are known.
 * What is typed is looked for in the title of the shelf, which finds all it has, and in the text a sprite names each texture with.
 *
 * @param shelf - The shelf
 * @param listings - What each library that was read holds
 * @param query - What is searched for, as toSpriteQuery gives it
 * @returns Each texture after its library
 */
export function listSprites(shelf: ISpriteShelf, listings: ReadonlyMap<string, ILibraryListing>, query: string): Array<readonly [library: string, texture: ILibraryTexture]> {
  const isWhole = shelf.title.toLowerCase().includes(query);

  return shelf.libraries.flatMap(library => (listings.get(library)?.textures ?? [])
    .filter(texture => (shelf.only === null || shelf.only.has(toSpriteText(library, texture.name).toLowerCase())) && (isWhole || matchesSprite(library, texture.name, query)))
    .map(texture => [library, texture] as const));
}
