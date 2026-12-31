/**
 * @description
 * The tools of the toolbox that draw nothing and put nothing on the canvas, but do something else with a press there
 */
export const EStageTool = {

  /**
   * @description
   * It zooms in and out where it is clicked, and to what it frames
   */
  ZOOM: "zoom",

  /**
   * @description
   * It takes the color of what is clicked for what is selected
   */
  COLOR: "color",
} as const;

/**
 * @description
 * Type definition for EStageTool values
 */
export type TStageTool = (typeof EStageTool)[keyof typeof EStageTool];
