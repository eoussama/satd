/**
 * @description
 * The units the rulers count in
 */
export const ERulerUnit = {

  /**
   * @description
   * The game's own units, of which its canvas is 640 wide and 448 tall: what a script places a TextDraw in
   */
  CANVAS: "canvas",

  /**
   * @description
   * The pixels of the target screen, which are what a player sees
   */
  PIXELS: "pixels",
} as const;

export type TRulerUnit = (typeof ERulerUnit)[keyof typeof ERulerUnit];
