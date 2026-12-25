import type { TAlignment, TFont } from "../enums/index.ts";
import type { TPreviewFont, TSpriteFont, TTextFont } from "../types/index.ts";

import { EAlignment, EFont } from "../enums/index.ts";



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

/**
 * @description
 * Check if the game reads the x of a text size as a place on the canvas, and not as a size.
 * It does for text that is aligned to the left, where lines wrap and the box ends at it, and for text that is
 * aligned to the right, where the click area is as wide as it is far from the position.
 * For centered text, for a sprite and for a model preview it is a size.
 * A place moves with the TextDraw it belongs to, and a size does not.
 * See "The three meanings of the text size" in docs/rendering/layout.md and "The rectangle" in
 * docs/rendering/selection.md.
 *
 * @param font - The font of the TextDraw
 * @param alignment - The side its text is aligned to
 * @returns True if the x of its text size is a place, false if it is a size
 */
export function isTextSizePlace(font: TFont, alignment: TAlignment): boolean {
  return isTextFont(font) && alignment !== EAlignment.CENTER;
}
