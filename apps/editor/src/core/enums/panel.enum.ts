/**
 * @description
 * The panels that stand at the right of the stage
 */
export const EPanel = {

  /**
   * @description
   * The panel between the stage and the side panel, which shows the document as text
   */
  SHEET: "sheet",

  /**
   * @description
   * The panel at the edge of the window, which has the properties of what is selected over the list of layers
   */
  SIDE: "side",
} as const;

export type TPanel = (typeof EPanel)[keyof typeof EPanel];
