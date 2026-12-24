/**
 * @description
 * How much an issue matters, numbered so that a worse one is a larger number.
 */
export const ESeverity = {
  /**
   * @description
   * The game shows the TextDraw, though not the way it was meant.
   */
  WARNING: 0,

  /**
   * @description
   * The game or the server refuses the TextDraw, drops it or shows an error in its place,
   * or the model cannot hold it.
   */
  ERROR: 1,
} as const;

export type TSeverity = (typeof ESeverity)[keyof typeof ESeverity];
