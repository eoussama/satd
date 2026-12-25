import type { EFont } from "../enums/index.ts";



/**
 * @description
 * The fonts that draw text, the only ones that have glyphs
 */
export type TTextFont = typeof EFont.GOTHIC | typeof EFont.SUBTITLES | typeof EFont.MENU | typeof EFont.PRICEDOWN;

/**
 * @description
 * The font that draws a sprite, the texture its TextDraw's text names
 */
export type TSpriteFont = typeof EFont.SPRITE;

/**
 * @description
 * The font that draws a model preview, a picture of the model its TextDraw is given
 */
export type TPreviewFont = typeof EFont.PREVIEW;
