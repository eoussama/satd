/**
 * @description
 * Why the stage shows the document in outline
 */
export const EOutlineReason = {

  /**
   * @description
   * The user chose the outline view
   */
  CHOSEN: "chosen",

  /**
   * @description
   * Nothing is known of the user's game, so there is no font and no texture to paint with
   */
  NO_GAME: "no-game",

  /**
   * @description
   * The browser gives no WebGL2, which the game view is painted with
   */
  NO_WEBGL: "no-webgl",
} as const;

export type TOutlineReason = (typeof EOutlineReason)[keyof typeof EOutlineReason];
