/**
 * @description
 * Which way something ready-made goes: a gradient from one color to the other, or a bar as it fills
 */
export const EPieceDirection = {
  ACROSS: "across",
  DOWN: "down",
  UP: "up",
} as const;

export type TPieceDirection = (typeof EPieceDirection)[keyof typeof EPieceDirection];

/**
 * @description
 * What stands in the middle of a radial progress
 */
export const EPieceText = {

  /**
   * @description
   * How full it is, which goes along with that
   */
  PERCENT: "percent",

  /**
   * @description
   * A text of the user's own
   */
  OWN: "own",

  /**
   * @description
   * Nothing
   */
  NONE: "none",
} as const;

export type TPieceText = (typeof EPieceText)[keyof typeof EPieceText];
