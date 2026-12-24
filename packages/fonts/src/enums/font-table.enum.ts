/**
 * @description
 * The two width tables of data/fonts.dat, numbered as the file numbers them under [FONT_ID].
 * Each is named after the font that reads it directly: fonts 0 and 2 share the first, fonts 1 and 3 the second.
 */
export const EFontTable = {
  GOTHIC: 0,
  SUBTITLES: 1,
} as const;

export type TFontTable = (typeof EFontTable)[keyof typeof EFontTable];
