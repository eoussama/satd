/**
 * @description
 * What a color is of that the color picker points at
 */
export const ESampleKind = {

  /**
   * @description
   * The letters of a text
   */
  TEXT: "text",

  /**
   * @description
   * The outline around the letters of a text
   */
  OUTLINE: "outline",

  /**
   * @description
   * The shadow of the letters of a text
   */
  SHADOW: "shadow",

  /**
   * @description
   * A box
   */
  BOX: "box",

  /**
   * @description
   * The picture of a sprite, or of a button in a text
   */
  PICTURE: "picture",

  /**
   * @description
   * The picture of a model
   */
  MODEL: "model",

  /**
   * @description
   * A part of what the game and SA-MP show over the screen
   */
  HUD: "hud",

  /**
   * @description
   * What lies behind the TextDraws
   */
  BACKGROUND: "background",

  /**
   * @description
   * Nothing: the checkerboard, or a place off the game's screen
   */
  NOTHING: "nothing",
} as const;

/**
 * @description
 * Type definition for ESampleKind values
 */
export type TSampleKind = (typeof ESampleKind)[keyof typeof ESampleKind];
