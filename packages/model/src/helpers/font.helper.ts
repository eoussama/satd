import type { TFont } from "../enums/index.ts";
import type { TPreviewFont, TSpriteFont, TTextFont } from "../types/index.ts";

import { EFont } from "../enums/index.ts";



/**
 * @description
 * Check if a font draws text, rather than a sprite or a model preview.
 * Where it does, the font is known from there on to be one of the four that have glyphs.
 *
 * @param font - The font to check
 * @returns True if the font draws text, false otherwise
 */
export function isTextFont(font: TFont): font is TTextFont {
  return font <= EFont.PRICEDOWN;
}

/**
 * @description
 * Check if a font draws a sprite, the texture its TextDraw's text names.
 * Where it does, the font is known from there on to be the sprite font.
 *
 * @param font - The font to check
 * @returns True if the font draws a sprite, false otherwise
 */
export function isSpriteFont(font: TFont): font is TSpriteFont {
  return font === EFont.SPRITE;
}

/**
 * @description
 * Check if a font draws a model preview, a picture of the model its TextDraw is given.
 * Where it does, the font is known from there on to be the model preview font.
 *
 * @param font - The font to check
 * @returns True if the font draws a model preview, false otherwise
 */
export function isPreviewFont(font: TFont): font is TPreviewFont {
  return font === EFont.PREVIEW;
}
