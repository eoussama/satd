/**
 * @description
 * What comes ready-made: things that take several TextDraws to draw, and are colored, moved and resized as one.
 * They are in the order they are listed in.
 */
export const EPieceKind = {

  /**
   * @description
   * A rectangle with round corners
   */
  PANEL: "panel",

  /**
   * @description
   * A rectangle with round corners and a text in it that can be clicked
   */
  BUTTON: "button",

  /**
   * @description
   * Four lines around nothing
   */
  FRAME: "frame",

  /**
   * @description
   * A rectangle that goes from one color to another, in strips
   */
  GRADIENT: "gradient",

  /**
   * @description
   * A bar that is as full as it is told to be
   */
  BAR: "bar",

  /**
   * @description
   * A ring that is as full as it is told to be, of dots or smooth
   */
  RADIAL: "radial",

  /**
   * @description
   * A rectangle with round corners under a bar with a title
   */
  WINDOW: "window",
} as const;

export type TPieceKind = (typeof EPieceKind)[keyof typeof EPieceKind];
