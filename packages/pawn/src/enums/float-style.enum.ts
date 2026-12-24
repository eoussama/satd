/**
 * @description
 * The ways a float is written in Pawn code
 */
export const EFloatStyle = {
  /**
   * @description
   * The shortest decimal that the compiler reads back as the same float32, such as 0.48.
   * It is the only style that is both exact and easy to read.
   */
  SHORTEST: "shortest",

  /**
   * @description
   * The six decimals the server's %f writes, which cuts the number and does not round it, such as 0.479999.
   * It is what the in-game editors write, and it does not always read back as the same float32.
   */
  CLASSIC: "classic",

  /**
   * @description
   * A fixed number of decimals, rounded, such as 0.480.
   * It reads back as the same float32 only when the decimals suffice.
   */
  FIXED: "fixed",
} as const;

export type TFloatStyle = (typeof EFloatStyle)[keyof typeof EFloatStyle];
