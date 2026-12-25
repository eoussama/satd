/**
 * @description
 * What a command of a display list paints. Every command paints one rectangle of the screen.
 */
export const ECommandKind = {
  /**
   * @description
   * A rectangle of one flat color, with no texture: the box behind a text
   */
  RECTANGLE: 0,

  /**
   * @description
   * A glyph, cut from one of the two font sheets
   */
  GLYPH: 1,

  /**
   * @description
   * The picture of a button of a gamepad, which a token put in a text
   */
  BUTTON: 2,

  /**
   * @description
   * A texture of a library, whole: a sprite
   */
  SPRITE: 3,

  /**
   * @description
   * The picture of a 3D model: a model preview
   */
  PREVIEW: 4,
} as const;

export type TCommandKind = (typeof ECommandKind)[keyof typeof ECommandKind];
