/**
 * @description
 * What the game's screen shows behind the TextDraws of a project
 */
export const EBackground = {

  /**
   * @description
   * Black, which is what an editor shows when it knows nothing of what a server draws behind its TextDraws
   */
  BLACK: "black",

  /**
   * @description
   * White, on which it shows how a TextDraw is read in front of a bright sky or a wall
   */
  WHITE: "white",

  /**
   * @description
   * One color throughout
   */
  COLOR: "color",

  /**
   * @description
   * Squares of two shades, which show where a TextDraw is see-through and how much
   */
  CHECKERBOARD: "checkerboard",

  /**
   * @description
   * A picture of the user's own, such as a screenshot of their server, stretched over the screen as the game stretches its frame
   */
  PICTURE: "picture",
} as const;

export type TBackground = (typeof EBackground)[keyof typeof EBackground];
