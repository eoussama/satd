/**
 * @description
 * What a call to one of the TextDraw functions does
 */
export const EPawnCall = {
  /**
   * @description
   * Creates a TextDraw at a position, with a text, and returns its handle
   */
  CREATE: "create",

  /**
   * @description
   * Sets one property of a TextDraw
   */
  SETTER: "setter",

  /**
   * @description
   * Replaces the text of a TextDraw
   */
  STRING: "string",

  /**
   * @description
   * Moves a TextDraw, which only open.mp can do
   */
  POSITION: "position",

  /**
   * @description
   * Shows a TextDraw to a player or to all, which is when a client learns its properties
   */
  SHOW: "show",

  /**
   * @description
   * Hides a TextDraw from a player or from all
   */
  HIDE: "hide",

  /**
   * @description
   * Destroys a TextDraw
   */
  DESTROY: "destroy",
} as const;

export type TPawnCall = (typeof EPawnCall)[keyof typeof EPawnCall];
