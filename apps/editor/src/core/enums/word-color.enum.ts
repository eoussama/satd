import { ETextColor } from "@satd/layout";



/**
 * @description
 * What the selected words of a text can be given in the row of dots: the color the text has by itself, and the seven the game knows within one
 */
export const EWordColor = {
  /**
   * @description
   * The color of the TextDraw
   */
  OWN: "own",

  ...ETextColor,
} as const;

export type TWordColor = (typeof EWordColor)[keyof typeof EWordColor];
