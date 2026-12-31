/**
 * @description
 * What a color is to a TextDraw it is given to, which says how it is called
 */
export const EColorRole = {

  /**
   * @description
   * The color of the letters
   */
  TEXT: "text",

  /**
   * @description
   * The color of the box
   */
  BOX: "box",

  /**
   * @description
   * What a sprite and a model are tinted with
   */
  TINT: "tint",

  /**
   * @description
   * The color of an outline and a shadow, or the one behind a model
   */
  BACKGROUND: "background",

  /**
   * @description
   * The main color of each of several kinds
   */
  ANY: "any",
} as const;

/**
 * @description
 * Type definition for EColorRole values
 */
export type TColorRole = (typeof EColorRole)[keyof typeof EColorRole];
