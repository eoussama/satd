import type { TFont } from "../enums/index.ts";

import { EFont } from "../enums/index.ts";



/**
 * @description
 * Check if a font draws text, rather than a sprite or a model preview
 *
 * @param font - The font to check
 * @returns True if the font draws text, false otherwise
 */
export function isTextFont(font: TFont): boolean {
  return font <= EFont.PRICEDOWN;
}

/**
 * @description
 * Check if a font draws a sprite, the texture its TextDraw's text names
 *
 * @param font - The font to check
 * @returns True if the font draws a sprite, false otherwise
 */
export function isSpriteFont(font: TFont): boolean {
  return font === EFont.SPRITE;
}

/**
 * @description
 * Check if a font draws a model preview, a picture of the model its TextDraw is given
 *
 * @param font - The font to check
 * @returns True if the font draws a model preview, false otherwise
 */
export function isPreviewFont(font: TFont): boolean {
  return font === EFont.PREVIEW;
}
