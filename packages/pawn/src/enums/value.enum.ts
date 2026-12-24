/**
 * @description
 * The kinds of values an expression of Pawn code can come to
 */
export const EPawnValue = {
  /**
   * @description
   * A whole number in the 32 bits of a cell, with a sign
   */
  CELL: "cell",

  /**
   * @description
   * A float32, which is what a cell tagged Float: holds
   */
  FLOAT: "float",

  /**
   * @description
   * A string, as the bytes the server makes of it
   */
  STRING: "string",
} as const;

export type TPawnValue = (typeof EPawnValue)[keyof typeof EPawnValue];
