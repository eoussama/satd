/**
 * @description
 * What a TextDraw that is moved or resized can catch on, each of which the user turns on or off
 */
export const ESnapTarget = {

  /**
   * @description
   * The guides, while they show
   */
  GUIDES: "guides",

  /**
   * @description
   * The lines of the grid
   */
  GRID: "grid",

  /**
   * @description
   * The game's screen: its edges and its middle
   */
  SCREEN: "screen",

  /**
   * @description
   * The other TextDraws: their sides and their middles
   */
  TEXTDRAWS: "textdraws",
} as const;

export type TSnapTarget = (typeof ESnapTarget)[keyof typeof ESnapTarget];
