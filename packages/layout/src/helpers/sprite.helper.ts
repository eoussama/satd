import type { TNullable } from "@eoussama/core";
import type { IVector2 } from "@satd/model";

import type { IRectangle, IScreen, ISpriteName } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { decodeText, encodeText } from "@satd/fonts";
import { MAX_SPRITE_TEXT_LENGTH, splitSpriteText } from "@satd/model";

import { SPRITE_LIBRARIES } from "../consts/index.ts";
import { ESpriteSource } from "../enums/index.ts";
import { getPixelsPerUnit } from "./screen.helper.ts";
import { checkText } from "./text.helper.ts";



/**
 * @description
 * The bytes of the slash and of the backslash, neither of which the client takes in the name of a sprite
 */
const SLASH_BYTES: ReadonlyArray<number> = [47, 92];

/**
 * @description
 * Take the text of a sprite apart the way the client does, into the library and the texture it names.
 * The client accepts the text only if it has a colon, is shorter than 64 bytes and has no slash and no backslash.
 * The text is then taken apart as the model takes one apart: at its first colon, with the name the game keeps
 * the library's dictionary under. The client takes the dictionary of its own three libraries from files of its own.
 * The text is the one the client keeps: a text it refuses for its tildes is taken apart as the message put in its place.
 * See "The name" and "How the library is found" in docs/rendering/sprites.md.
 *
 * @param text - The text of the sprite
 * @returns The library and the texture the text names, or null if the client loads no texture for it
 */
export function parseSpriteName(text: string): TNullable<ISpriteName> {
  const { bytes } = checkText(encodeText(text).bytes);
  const name = splitSpriteText(decodeText(bytes));

  if (isNil(name) || bytes.length > MAX_SPRITE_TEXT_LENGTH || bytes.some(byte => SLASH_BYTES.includes(byte))) {
    return null;
  }

  return { ...name, source: SPRITE_LIBRARIES.get(name.library) ?? ESpriteSource.FILE };
}

/**
 * @description
 * Find the rectangle the client draws a sprite or a model preview in.
 * The text size is a width and a height from the position, each scaled by its own axis, unlike for text.
 * The client does not check their signs: a size below zero puts the right edge left of the left one,
 * or the bottom above the top, and the picture is drawn turned around.
 * Every step is rounded to 32 bits with Math.fround, in the client's order.
 * See "The rectangle" in docs/rendering/sprites.md and "In floats" in docs/rendering/canvas.md.
 *
 * @param position - The position of the TextDraw, in units
 * @param size - The text size of the TextDraw, in units
 * @param screen - The screen
 * @returns The rectangle, in pixels
 */
export function toSpriteRectangle(position: IVector2, size: IVector2, screen: IScreen): IRectangle {
  const unit = getPixelsPerUnit(screen);
  const x = Math.fround(position.x);
  const y = Math.fround(position.y);

  return {
    left: Math.fround(x * unit.x),
    top: Math.fround(y * unit.y),
    right: Math.fround(Math.fround(x + Math.fround(size.x)) * unit.x),
    bottom: Math.fround(Math.fround(y + Math.fround(size.y)) * unit.y),
  };
}
