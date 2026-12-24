/**
 * @description
 * What a parameter of a TextDraw function takes
 */
export const EPawnType = {
  /**
   * @description
   * A float32, the Float: tag
   */
  FLOAT: "float",

  /**
   * @description
   * A whole number
   */
  INTEGER: "integer",

  /**
   * @description
   * A switch: 1 and 0 on SA-MP, true and false on open.mp
   */
  BOOLEAN: "boolean",

  /**
   * @description
   * A color, 0xRRGGBBAA in one cell
   */
  COLOR: "color",

  /**
   * @description
   * A font: a number on SA-MP, a named constant on open.mp
   */
  FONT: "font",

  /**
   * @description
   * An alignment: a number on SA-MP, a named constant on open.mp
   */
  ALIGNMENT: "alignment",

  /**
   * @description
   * A text
   */
  STRING: "string",
} as const;

export type TPawnType = (typeof EPawnType)[keyof typeof EPawnType];
