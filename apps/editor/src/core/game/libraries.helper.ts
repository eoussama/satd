import type { TNullable } from "@eoussama/core";

import type { IGameReport, ILibraryListing, IThumbnail } from "../types/game.type.ts";

import { useGameStore } from "../../state/game.state.ts";
import { THUMBNAIL_LIMIT, THUMBNAIL_SIZE } from "../consts/sprite.const.ts";
import { toSpriteText } from "../sprite/sprite.helper.ts";
import { getGameClient } from "./client.helper.ts";



/**
 * @description
 * What the page holds of the sprite libraries of a game, each asked of the worker once
 */
interface IHeld {

  /**
   * @description
   * What is known of the game they were asked of. Another game, or the same one read again, starts anew.
   */
  readonly game: TNullable<IGameReport>;

  /**
   * @description
   * What each library holds, by its name, as it was asked for
   */
  readonly listings: Map<string, Promise<ILibraryListing>>;

  /**
   * @description
   * The small picture of each texture, by the text a sprite names it with, in the order they were asked for
   */
  readonly thumbnails: Map<string, Promise<TNullable<IThumbnail>>>;
}

let held: IHeld = { game: null, listings: new Map(), thumbnails: new Map() };

/**
 * @description
 * Get what the page holds for the game as it is known now, which is nothing once the game is another
 *
 * @returns What is held
 */
function hold(): IHeld {
  const { game } = useGameStore.getState();

  if (held.game !== game) {
    held = { game, listings: new Map(), thumbnails: new Map() };
  }

  return held;
}

/**
 * @description
 * Read what a sprite library of the user's game holds: its textures, with their sizes and nothing decoded.
 * A library is read once for a game. One that could not be asked for is taken as holding nothing, and is asked for again
 * the next time.
 *
 * @param library - The library, which is what a sprite writes before its colon
 * @returns A promise that settles with what the library holds
 */
export async function readLibrary(library: string): Promise<ILibraryListing> {
  const { listings } = hold();
  const asked = listings.get(library);

  if (asked !== undefined) {
    return asked;
  }

  const listing = getGameClient().library(library).catch((): ILibraryListing => {
    listings.delete(library);

    return { textures: [], problems: [] };
  });

  listings.set(library, listing);

  return listing;
}

/**
 * @description
 * Read the small picture of a texture of a sprite library, for a list to show. It is made once for a game,
 * and kept while the page holds few enough of them: the ones asked for longest ago give way.
 *
 * @param library - The library of the texture
 * @param texture - The texture
 * @returns A promise that settles with the small picture, or with null if the game has no such texture or it could not be read
 */
export async function readThumbnail(library: string, texture: string): Promise<TNullable<IThumbnail>> {
  const { thumbnails } = hold();
  const key = toSpriteText(library, texture);
  const asked = thumbnails.get(key);

  if (asked !== undefined) {
    return asked;
  }

  const thumbnail = getGameClient().thumbnail(library, texture, THUMBNAIL_SIZE).catch(() => {
    thumbnails.delete(key);

    return null;
  });

  thumbnails.set(key, thumbnail);

  for (const oldest of thumbnails.keys()) {
    if (thumbnails.size <= THUMBNAIL_LIMIT) {
      break;
    }

    thumbnails.delete(oldest);
  }

  return thumbnail;
}

/**
 * @description
 * Let go of what the page holds of a sprite library whose file is another by now, as that of a custom model that was given anew
 *
 * @param library - The library
 */
export function forgetLibrary(library: string): void {
  const { listings, thumbnails } = hold();

  listings.delete(library);

  for (const key of thumbnails.keys()) {
    if (key.startsWith(toSpriteText(library, ""))) {
      thumbnails.delete(key);
    }
  }
}
