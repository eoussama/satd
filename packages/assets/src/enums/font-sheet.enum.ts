/**
 * @description
 * The two textures of fonts.txd, by the names the game finds them under.
 * Each is a sheet of glyphs that holds two of the four fonts that draw text.
 */
export const EFontSheet = {
  /**
   * @description
   * The sheet of fonts 1 and 3
   */
  FONT1: "font1",

  /**
   * @description
   * The sheet of fonts 0 and 2
   */
  FONT2: "font2",
} as const;

export type TFontSheet = (typeof EFontSheet)[keyof typeof EFontSheet];
