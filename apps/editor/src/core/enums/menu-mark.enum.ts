/**
 * @description
 * The kinds of picture a row of the command menu can start with
 */
export const EMenuMark = {

  /**
   * @description
   * A color
   */
  COLOR: "color",

  /**
   * @description
   * A texture of a sprite library of the user's game
   */
  SPRITE: "sprite",

  /**
   * @description
   * A model of the user's game
   */
  MODEL: "model",

  /**
   * @description
   * The kind of a TextDraw
   */
  KIND: "kind",

  /**
   * @description
   * A group of the document
   */
  GROUP: "group",

  /**
   * @description
   * How much an issue matters
   */
  ISSUE: "issue",
} as const;

export type TMenuMarkKind = (typeof EMenuMark)[keyof typeof EMenuMark];
