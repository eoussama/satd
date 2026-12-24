/**
 * @description
 * The two sheets glyphs are cut from, each under the name its texture has in models/fonts.txd.
 * The game finds a texture by its name without regard to case.
 */
export const EFontSheet = {
  FONT1: "font1",
  FONT2: "font2",
} as const;

export type TFontSheet = (typeof EFontSheet)[keyof typeof EFontSheet];
