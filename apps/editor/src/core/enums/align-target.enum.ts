/**
 * @description
 * What the selected TextDraws are aligned to and spread over
 */
export const EAlignTarget = {

  /**
   * @description
   * The rectangle around them all, which is where they are already
   */
  SELECTION: "selection",

  /**
   * @description
   * The game's screen
   */
  SCREEN: "screen",
} as const;

export type TAlignTarget = (typeof EAlignTarget)[keyof typeof EAlignTarget];
