/**
 * @description
 * The three sprite libraries the client has a texture dictionary of its own for, each under its name.
 * The client compares the name of a library with them exactly, in small letters: HUD is not hud.
 */
export const ESpriteLibrary = {
  /**
   * @description
   * The game's HUD dictionary, which is always loaded
   */
  HUD: "hud",

  /**
   * @description
   * The client's own samaps.txd, in its SAMP folder
   */
  SAMAPS: "samaps",

  /**
   * @description
   * The client's own vehicles128.txd, in its SAMP folder.
   * Its name is the one name longer than the 10 characters the client tells any other library by.
   */
  VEHICLE_PREVIEW: "vehicleprev",
} as const;

export type TSpriteLibrary = (typeof ESpriteLibrary)[keyof typeof ESpriteLibrary];
