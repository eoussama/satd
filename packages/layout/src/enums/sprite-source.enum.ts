/**
 * @description
 * Where the client takes the texture dictionary of a sprite from, which the name of the sprite's library decides
 */
export const ESpriteSource = {
  /**
   * @description
   * The game's HUD dictionary, which is always loaded: the library is exactly hud
   */
  HUD: 0,

  /**
   * @description
   * The client's own samaps.txd, in its SAMP folder: the library is exactly samaps
   */
  SAMAPS: 1,

  /**
   * @description
   * The client's own vehicles128.txd, in its SAMP folder: the library is exactly vehicleprev
   */
  VEHICLE_PREVIEW: 2,

  /**
   * @description
   * A dictionary the game already has under the library's name, or else the file of that name in models\txd:
   * any other library
   */
  FILE: 3,
} as const;

export type TSpriteSource = (typeof ESpriteSource)[keyof typeof ESpriteSource];
