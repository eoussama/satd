/**
 * @description
 * The options of the view that are either on or off
 */
export const EViewOption = {

  /**
   * @description
   * The grid drawn over the game's screen, in canvas units
   */
  GRID: "grid",

  /**
   * @description
   * The rulers along the top and the left of the stage, in canvas units
   */
  RULERS: "rulers",

  /**
   * @description
   * The guides that were dragged out of the rulers. Hidden ones catch nothing.
   */
  GUIDES: "guides",

  /**
   * @description
   * Whether what is moved or resized catches on the guides, the grid, the screen and the other TextDraws
   */
  SNAPPING: "snapping",

  /**
   * @description
   * Whether the TextDraws are shown in outline, in place of the way the game draws them
   */
  OUTLINE: "outline",
} as const;

export type TViewOption = (typeof EViewOption)[keyof typeof EViewOption];
