/**
 * @description
 * The kinds of TextDraw a scripter tells apart. The game has one record for all of them:
 * its font decides between text, a sprite and a model preview, and a box is text that shows nothing but its box.
 */
export const ETextDrawKind = {

  /**
   * @description
   * Text in one of the four fonts that draw letters
   */
  TEXT: "text",

  /**
   * @description
   * A plain rectangle: text with its box on, whose letters are all blanks
   */
  BOX: "box",

  /**
   * @description
   * A picture from the game's texture files, which its text names
   */
  SPRITE: "sprite",

  /**
   * @description
   * A picture of a model of the game: a skin, a vehicle or an object
   */
  PREVIEW: "preview",
} as const;

export type TTextDrawKind = (typeof ETextDrawKind)[keyof typeof ETextDrawKind];
