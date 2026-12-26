/**
 * @description
 * The kinds of value the command menu sets, which decide how one is given
 */
export const EMenuControl = {

  /**
   * @description
   * Something that is on or off. It is switched where it is listed.
   */
  SWITCH: "switch",

  /**
   * @description
   * One of a few values, which are listed one level down
   */
  CHOICE: "choice",

  /**
   * @description
   * One number, or a few that belong together, such as a place. They are typed.
   */
  NUMBERS: "numbers",

  /**
   * @description
   * A color, which is typed or picked among named ones
   */
  COLOR: "color",

  /**
   * @description
   * A text, which is typed
   */
  TEXT: "text",
} as const;

export type TMenuControlKind = (typeof EMenuControl)[keyof typeof EMenuControl];
