import type { TColor } from "@satd/model";

import type { IBackground } from "../types/background.type.ts";

import { EBackground } from "../enums/background.enum.ts";



/**
 * @description
 * What an alpha of a color is when the color hides all of what lies behind it
 */
const SOLID = 0xFF;

/**
 * @description
 * White, which hides all of what lies behind it
 */
const WHITE = 0xFFFFFFFF;

/**
 * @description
 * Check if two backgrounds are the same: the same thing shown, and the same color and picture kept
 *
 * @param first - A background
 * @param second - Another background
 * @returns True if nothing tells the two apart, false otherwise
 */
export function isSameBackground(first: IBackground, second: IBackground): boolean {
  return first === second || (first.kind === second.kind && first.color === second.color && (first.scene ?? null) === (second.scene ?? null));
}

/**
 * @description
 * Tell the color the game's screen starts from before the TextDraws are painted on it, the way the game view takes it.
 * Black, white and a color hide all of what lies behind the screen, as a frame of the game does, so the TextDraws are painted
 * over them exactly as the game paints over its frame. A checkerboard and a picture are drawn under the screen,
 * which starts with nothing, so that they show through wherever the TextDraws do not hide them.
 *
 * @param background - What the screen shows behind the TextDraws
 * @returns The color the screen starts from, with an alpha of nothing when what is behind the screen is drawn under it
 */
export function getScreenColor(background: IBackground): TColor {
  switch (background.kind) {
    case EBackground.BLACK:
      return SOLID;

    case EBackground.WHITE:
      return WHITE;

    case EBackground.COLOR:
      return ((background.color & ~SOLID) | SOLID) >>> 0;

    default:
      return 0;
  }
}
