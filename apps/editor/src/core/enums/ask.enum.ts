/**
 * @description
 * What the properties panel can be asked for from elsewhere, such as from the canvas: the way to change what a TextDraw shows, or the palettes
 */
export const EAsk = {

  /**
   * @description
   * The field of the text
   */
  TEXT: "text",

  /**
   * @description
   * What picks the texture of a sprite
   */
  SPRITE: "sprite",

  /**
   * @description
   * What picks the model of a model preview
   */
  MODEL: "model",

  /**
   * @description
   * What picks the color of a box
   */
  BOX_COLOR: "box-color",

  /**
   * @description
   * The field of where the selected guide is
   */
  GUIDE: "guide",

  /**
   * @description
   * The section of the palettes, which has the keys then
   */
  PALETTES: "palettes",
} as const;

export type TAsk = (typeof EAsk)[keyof typeof EAsk];
