/**
 * @description
 * What the game draws a TextDraw as. Its font decides it, but for a sprite or a model preview
 * the client holds no texture slot for: that one is drawn as text.
 */
export const ELayoutKind = {
  /**
   * @description
   * Lines of text, with a box behind them if the TextDraw uses one
   */
  TEXT: 0,

  /**
   * @description
   * One texture, stretched over a rectangle
   */
  SPRITE: 1,

  /**
   * @description
   * One picture of a 3D model, stretched over a rectangle
   */
  PREVIEW: 2,
} as const;

export type TLayoutKind = (typeof ELayoutKind)[keyof typeof ELayoutKind];
