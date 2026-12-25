/**
 * @description
 * Where the client takes a sprite library from, which says how sure a sprite of it is to show.
 * See "How the client finds a library" in docs/assets.md.
 */
export const ESpriteSource = {
  /**
   * @description
   * A dictionary the game loads as it starts and keeps: its sprites show at any time
   */
  GAME: "game",

  /**
   * @description
   * A file of the game's folder models/txd, which the client loads when a sprite first names it
   */
  FILE: "file",

  /**
   * @description
   * A file SA-MP installs, in its own folder
   */
  SAMP: "samp",

  /**
   * @description
   * The dictionary of a weapon, in an archive of the game: its sprite shows only while the game has the weapon in memory
   */
  WEAPON: "weapon",
} as const;

export type TSpriteSource = (typeof ESpriteSource)[keyof typeof ESpriteSource];
