/**
 * @description
 * The fonts of a TextDraw, numbered as the game numbers them.
 * The first four draw text, the last two draw an image in its place.
 */
export const EFont = {
  GOTHIC: 0,
  SUBTITLES: 1,
  MENU: 2,
  PRICEDOWN: 3,
  SPRITE: 4,
  PREVIEW: 5,
} as const;

export type TFont = (typeof EFont)[keyof typeof EFont];
