/**
 * @description
 * The panels that stand at the sides of the stage
 */
export const EPanel = {

  /**
   * @description
   * The panel at the left, which lists the TextDraws of the document
   */
  LAYERS: "layers",

  /**
   * @description
   * The panel between the layers and the stage, which shows the document as text
   */
  SHEET: "sheet",

  /**
   * @description
   * The panel at the right, which shows the properties of what is selected
   */
  PROPERTIES: "properties",
} as const;

export type TPanel = (typeof EPanel)[keyof typeof EPanel];
