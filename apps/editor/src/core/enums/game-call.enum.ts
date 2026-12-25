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
   * Take the way to the archives of the game from a folder that was read before
   */
  ATTACH: "attach",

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
   * Render a model preview
   */
  PREVIEW: "preview",

  /**
   * @description
   * Render a small picture of a model
   */
  PORTRAIT: "portrait",

  /**
   * @description
   * Keep what was read for the models and the sprites the document uses
   */
  KEEP: "keep",

  /**
   * @description
   * Tell which of the files kept for models nothing uses
   */
  UNUSED: "unused",

  /**
   * @description
   * Let go of files that are kept
   */
  DROP: "drop",

  /**
   * @description
   * Take the custom models of a project
   */
  CUSTOMS: "customs",

  /**
   * @description
   * Take a custom model in
   */
  TAKE_CUSTOM: "take-custom",

  /**
   * @description
   * Read what the game calls its models
   */
  NAMES: "names",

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
