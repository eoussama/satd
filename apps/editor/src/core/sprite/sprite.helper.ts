import type { TNullable } from "@eoussama/core";
import type { ILibraryFile, ILibraryTexture } from "@satd/game";

import type { ILibraryListing } from "../types/game.type.ts";

import { splitSpriteText } from "@satd/model";



/**
 * @description
 * Write the text a sprite names a texture with: the library, a colon, and the texture
 *
 * @param library - The library, as its file is called without its extension
 * @param texture - The texture
 * @returns The text of the sprite
 */
export function toSpriteText(library: string, texture: string): string {
  return `${library}:${texture}`;
}

/**
 * @description
 * Bring what is typed to search with to what it is compared as: without the spaces around it, in lowercase.
 * The game tells neither a library nor a texture by its letter case, so a search does not either.
 *
 * @param typed - What was typed
 * @returns What to search for, which is empty when nothing is searched for
 */
export function toSpriteQuery(typed: string): string {
  return typed.trim().toLowerCase();
}

/**
 * @description
 * Check if a texture is what is searched for: the text a sprite would name it with holds what was typed.
 * So the name of a library finds all of its textures, the name of a texture finds it in every library,
 * and a library, a colon and the start of a texture narrow it down to that library.
 *
 * @param library - The library of the texture
 * @param texture - The texture
 * @param query - What is searched for, as toSpriteQuery gives it
 * @returns True if the texture matches or nothing is searched for, false otherwise
 */
export function matchesSprite(library: string, texture: string, query: string): boolean {
  return query === "" || toSpriteText(library, texture).toLowerCase().includes(query);
}

/**
 * @description
 * Check if a library is listed for what is searched for: its name holds what was typed, or one of its textures matches.
 * A library whose textures are not known yet is listed by its name alone.
 *
 * @param library - The library
 * @param listing - What the library holds, or nothing while that is not known
 * @param query - What is searched for, as toSpriteQuery gives it
 * @returns True if the library is listed, false otherwise
 */
export function matchesLibrary(library: string, listing: ILibraryListing | undefined, query: string): boolean {
  return query === "" || library.toLowerCase().includes(query) || (listing?.textures.some(texture => matchesSprite(library, texture.name, query)) ?? false);
}

/**
 * @description
 * Find the library the text of a sprite names among the ones the game has, whatever its letter case
 *
 * @param text - The text of the sprite
 * @param libraries - The libraries the game has
 * @returns The name of the library as its file has it, or null if the text names none of them
 */
export function findSpriteLibrary(text: string, libraries: ReadonlyArray<ILibraryFile>): TNullable<string> {
  const named = splitSpriteText(text)?.library.toLowerCase();

  return libraries.find(library => library.name.toLowerCase() === named)?.name ?? null;
}

/**
 * @description
 * Check if the text of a sprite names a texture of a library, whatever its letter case
 *
 * @param text - The text of the sprite
 * @param library - The library
 * @param texture - The texture
 * @returns True if the text names the texture, false otherwise
 */
export function isSpriteText(text: string, library: string, texture: string): boolean {
  return text.toLowerCase() === toSpriteText(library, texture).toLowerCase();
}

/**
 * @description
 * Tell the textures of a library apart, for a list that shows them. A library can hold two textures of one name,
 * which the game tells apart by their order alone: the first of a name goes by the name, and each next one
 * by the name and which one of that name it is.
 *
 * @param textures - The textures, in the order the library holds them
 * @returns Each texture after what tells it from the others
 */
export function keyTextures(textures: ReadonlyArray<ILibraryTexture>): Array<readonly [key: string, texture: ILibraryTexture]> {
  const seen = new Map<string, number>();

  return textures.map((texture) => {
    const earlier = seen.get(texture.name) ?? 0;

    seen.set(texture.name, earlier + 1);

    return [earlier === 0 ? texture.name : `${texture.name}:${earlier}`, texture] as const;
  });
}
