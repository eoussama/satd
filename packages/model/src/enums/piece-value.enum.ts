/**
 * @description
 * What a setting of something ready-made takes
 */
export const EPieceValue = {

  /**
   * @description
   * A color, which can follow one of a palette
   */
  COLOR: "color",

  /**
   * @description
   * A text, as a TextDraw has it
   */
  TEXT: "text",

  /**
   * @description
   * A number from a least to a most
   */
  NUMBER: "number",

  /**
   * @description
   * One of a few values
   */
  CHOICE: "choice",
} as const;

export type TPieceValueKind = (typeof EPieceValue)[keyof typeof EPieceValue];
