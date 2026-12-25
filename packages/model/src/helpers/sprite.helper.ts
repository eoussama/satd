import type { TNullable } from "@eoussama/core";

import type { ISpriteText } from "../types/index.ts";

import { MAX_SPRITE_LIBRARY_LENGTH } from "../consts/index.ts";
import { ESpriteLibrary } from "../enums/index.ts";



/**
 * @description
 * What stands between the library of a sprite and its texture
 */
const SEPARATOR = ":";

/**
 * @description
 * The names of the libraries the client has a texture dictionary of its own for
 */
const OWN_LIBRARIES: ReadonlyArray<string> = Object.values(ESpriteLibrary);

/**
 * @description
 * Take the text of a sprite apart the way the client does, into the library and the texture it names.
 * The library is what stands before the first colon, and the texture everything after it.
 * The client knows three libraries by their exact names, in small letters, and keeps the dictionary of each
 * under that name. It keeps the dictionary of any other library under the first 10 characters of its name,
 * and looks for one the game already has by those 10 alone.
 * Whether the client takes the text is not told here: it loads no texture for a text of 64 characters or more,
 * or for one that holds a slash or a backslash.
 * A client with custom models reads a library of mdl and a number as the dictionary of that model.
 * The client this project follows has none, and takes such a library for any other.
 * A character is counted as one UTF-16 code unit, which is one byte for every character of the game's own set.
 * See "The name" and "How the library is found" in docs/rendering/sprites.md.
 *
 * @param text - The text of the sprite
 * @returns The library and the texture the text names, or null if the text has no colon
 */
export function splitSpriteText(text: string): TNullable<ISpriteText> {
  const separator = text.indexOf(SEPARATOR);

  if (separator === -1) {
    return null;
  }

  const library = text.slice(0, separator);

  return {
    library,
    texture: text.slice(separator + SEPARATOR.length),
    dictionary: OWN_LIBRARIES.includes(library) ? library : library.slice(0, MAX_SPRITE_LIBRARY_LENGTH),
  };
}
