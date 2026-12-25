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

  /**
   * @description
   * The graphics card paints nothing for now: the browser took its context away, or the screen is larger than the card holds
   */
  NOT_PAINTED: "not-painted",
} as const;

export type TOutlineReason = (typeof EOutlineReason)[keyof typeof EOutlineReason];
