/**
 * @description
 * What the page asks of the worker that reads the user's game, each named after what the service does for it
 */
export const EGameCall = {

  /**
   * @description
   * Read a listing of files the user handed over
   */
  READ: "read",

  /**
   * @description
   * Start from what the browser kept of the game
   */
  RESTORE: "restore",

  /**
   * @description
   * Forget the game
   */
  FORGET: "forget",

  /**
   * @description
   * Read textures a screen needs
   */
  TEXTURES: "textures",

  /**
   * @description
   * Read what a sprite library holds
   */
  LIBRARY: "library",

  /**
   * @description
   * Make a small version of a texture
   */
  THUMBNAIL: "thumbnail",
} as const;

export type TGameCall = (typeof EGameCall)[keyof typeof EGameCall];
