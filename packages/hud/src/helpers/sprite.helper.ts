import type { IRectangle, TCommand } from "@satd/layout";
import type { TColor } from "@satd/model";

import type { THudPart } from "../enums/index.ts";

import { isNil } from "@eoussama/core";
import { ECommandKind, parseSpriteName } from "@satd/layout";
import { PLAIN_TINT } from "../consts/index.ts";



/**
 * @description
 * Paint a texture of the game over a rectangle, the way a sprite is painted
 *
 * @param part - The part of the HUD it is for
 * @param text - The library and the texture, as a sprite names them
 * @param rectangle - The rectangle, in pixels. One that is turned around shows the texture mirrored.
 * @param color - The color every texel is multiplied by, none unless given
 * @returns The sprite, or nothing for a text that names no texture
 */
export function createSprite(part: THudPart, text: string, rectangle: IRectangle, color: TColor = PLAIN_TINT): Array<TCommand> {
  const name = parseSpriteName(text);

  return isNil(name) ? [] : [{ kind: ECommandKind.SPRITE, textdrawId: part, rectangle, name, color }];
}
