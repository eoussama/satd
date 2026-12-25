/**
 * @description
 * What makes the game empty its font buffer, which is when the text it holds reaches the screen
 */
export const EFlushCause = {
  /**
   * @description
   * The print the game is about to write is cut from another sheet than the text the buffer holds.
   * Fonts 0 and 2 are cut from one sheet, fonts 1 and 3 from the other. The text of a sprite or of a model preview
   * without a texture slot is cut from neither, and counts as text of a sheet of its own for each of the two.
   */
  SHEET: 0,

  /**
   * @description
   * The buffer has no room left for the print the game is about to write
   */
  FULL: 1,

  /**
   * @description
   * The frame ends. Text that is still in the buffer once the last TextDraw is drawn stays there,
   * and the game empties the buffer after its screen fade.
   */
  END: 2,
} as const;

export type TFlushCause = (typeof EFlushCause)[keyof typeof EFlushCause];
