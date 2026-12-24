/**
 * @description
 * The ways a color is written in Pawn code
 */
export const EColorStyle = {
  /**
   * @description
   * As 0xRRGGBBAA, which shows the four channels
   */
  HEX: "hex",

  /**
   * @description
   * As the signed decimal number a cell holds, which is what the in-game editors write
   */
  DECIMAL: "decimal",
} as const;

export type TColorStyle = (typeof EColorStyle)[keyof typeof EColorStyle];
