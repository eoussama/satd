import type { TAlignment, TFont } from "@satd/model";

import { EAlignment, EFont } from "@satd/model";



/**
 * @description
 * The named constants a script passes in the place of a number, from both standard libraries:
 * true and false, and the fonts and alignments of open.mp under every name it gives them.
 * TEXT_DRAW_FONT_BANK is font 0 and TEXT_DRAW_FONT_BANK_GOTHIC is font 2, so a name is matched whole.
 */
export const PAWN_CONSTANTS: Readonly<Record<string, number>> = {
  true: 1,
  false: 0,
  UNKNOWN_TEXT_DRAW_FONT: -1,
  TEXT_DRAW_FONT_0: 0,
  TEXT_DRAW_FONT_1: 1,
  TEXT_DRAW_FONT_2: 2,
  TEXT_DRAW_FONT_3: 3,
  TEXT_DRAW_FONT_SPRITE_DRAW: 4,
  TEXT_DRAW_FONT_MODEL_PREVIEW: 5,
  TEXT_DRAW_FONT_BANK: 0,
  TEXT_DRAW_FONT_STANDARD: 1,
  TEXT_DRAW_FONT_SPACEAGE: 2,
  TEXT_DRAW_FONT_HEADING: 3,
  TEXT_DRAW_FONT_BECKETT_REGULAR: 0,
  TEXT_DRAW_FONT_AHARONI_BOLD: 1,
  TEXT_DRAW_FONT_BANK_GOTHIC: 2,
  TEXT_DRAW_FONT_PRICEDOWN: 3,
  TEXT_DRAW_FONT_SPRITE: 4,
  TEXT_DRAW_FONT_PREVIEW: 5,
  UNKNOWN_TEXT_DRAW_ALIGN: -1,
  TEXT_DRAW_ALIGN_LEFT: 1,
  TEXT_DRAW_ALIGN_CENTRE: 2,
  TEXT_DRAW_ALIGN_CENTER: 2,
  TEXT_DRAW_ALIGN_RIGHT: 3,
};

/**
 * @description
 * The name open.mp code gives each font: the numbered ones, which other tools and the documentation use most,
 * and for the two fonts that draw no text the names SA-MP's includes have too
 */
export const FONT_NAMES: Readonly<Record<TFont, string>> = {
  [EFont.GOTHIC]: "TEXT_DRAW_FONT_0",
  [EFont.SUBTITLES]: "TEXT_DRAW_FONT_1",
  [EFont.MENU]: "TEXT_DRAW_FONT_2",
  [EFont.PRICEDOWN]: "TEXT_DRAW_FONT_3",
  [EFont.SPRITE]: "TEXT_DRAW_FONT_SPRITE_DRAW",
  [EFont.PREVIEW]: "TEXT_DRAW_FONT_MODEL_PREVIEW",
};

/**
 * @description
 * The name open.mp code gives each alignment
 */
export const ALIGNMENT_NAMES: Readonly<Record<TAlignment, string>> = {
  [EAlignment.LEFT]: "TEXT_DRAW_ALIGN_LEFT",
  [EAlignment.CENTER]: "TEXT_DRAW_ALIGN_CENTER",
  [EAlignment.RIGHT]: "TEXT_DRAW_ALIGN_RIGHT",
};
