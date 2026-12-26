/**
 * @description
 * The clients that show the map each in a shape of their own. Everything else of the HUD is the same in all of them.
 */
export const EHudClient = {

  /**
   * @description
   * SA-MP 0.3.7-R3, R4 and R5 as they are installed: on a screen of 16:10 or wider the map keeps its shape, and is a little larger than the game's
   */
  CURRENT: "current",

  /**
   * @description
   * SA-MP 0.3.DL: on a screen of 16:10 or wider the map keeps its shape
   */
  DL: "dl",

  /**
   * @description
   * The game alone, SA-MP 0.3.7-R1 and R2, and any later one with /hudscalefix off: the map is stretched with the screen like the rest
   */
  STRETCHED: "stretched",
} as const;

export type THudClient = (typeof EHudClient)[keyof typeof EHudClient];
