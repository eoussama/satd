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
