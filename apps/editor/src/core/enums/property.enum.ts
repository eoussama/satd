/**
 * @description
 * The properties of a TextDraw the panel shows, each as a scripter sets it.
 * A property the game takes as a pair, such as the position, is one property here.
 */
export const EProperty = {

  /**
   * @description
   * The Pawn variable the TextDraw is exported as
   */
  NAME: "name",

  /**
   * @description
   * Whether it is made once for the server or once for each player
   */
  SCOPE: "scope",

  /**
   * @description
   * Its font, which also decides whether it draws text, a sprite or a model preview
   */
  FONT: "font",

  /**
   * @description
   * Its text, or the texture a sprite names
   */
  TEXT: "text",

  /**
   * @description
   * The x and y it is created at
   */
  POSITION: "position",

  /**
   * @description
   * The scale of its letters
   */
  LETTER_SIZE: "letter-size",

  /**
   * @description
   * The x and y TextDrawTextSize takes
   */
  TEXT_SIZE: "text-size",

  /**
   * @description
   * The side its text is aligned to
   */
  ALIGNMENT: "alignment",

  /**
   * @description
   * The color of its text, or what tints a sprite or a model preview
   */
  COLOR: "color",

  /**
   * @description
   * Whether a box is drawn behind its text
   */
  USE_BOX: "use-box",

  /**
   * @description
   * The color of its box
   */
  BOX_COLOR: "box-color",

  /**
   * @description
   * The size of its outline
   */
  OUTLINE: "outline",

  /**
   * @description
   * The size of its shadow
   */
  SHADOW: "shadow",

  /**
   * @description
   * The color of its shadow or outline, and what lies behind a model preview
   */
  BACKGROUND_COLOR: "background-color",

  /**
   * @description
   * Whether each letter takes its own width
   */
  PROPORTIONAL: "proportional",

  /**
   * @description
   * Whether a player can click it
   */
  SELECTABLE: "selectable",

  /**
   * @description
   * What a model preview shows: the model, how it is turned and how far the camera stands
   */
  PREVIEW: "preview",

  /**
   * @description
   * The two colors a model preview paints a vehicle with
   */
  VEHICLE_COLORS: "vehicle-colors",
} as const;

export type TProperty = (typeof EProperty)[keyof typeof EProperty];
