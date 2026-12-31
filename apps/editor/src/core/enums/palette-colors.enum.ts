/**
 * @description
 * How the Pawn code writes a color that follows one of a palette
 */
export const EPaletteColors = {
  /**
   * @description
   * As its number, where it is used
   */
  VALUES: "values",

  /**
   * @description
   * By its name, which a #define line above the code has the number for
   */
  NAMES: "names",
} as const;

export type TPaletteColors = (typeof EPaletteColors)[keyof typeof EPaletteColors];
