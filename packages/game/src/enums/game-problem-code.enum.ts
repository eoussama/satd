/**
 * @description
 * What can be wrong with what a game folder holds, each named after what it is
 */
export const EGameProblemCode = {
  /**
   * @description
   * A file is not there: the folder does not have it, or it was not kept and there is no folder to read it from
   */
  MISSING_FILE: "missing-file",

  /**
   * @description
   * A file is there and could not be read
   */
  UNREADABLE_FILE: "unreadable-file",

  /**
   * @description
   * The file of glyph widths is not one the game could read two whole tables from, so it gives no widths
   */
  INVALID_FONT_DATA: "invalid-font-data",

  /**
   * @description
   * Something is odd about the file of glyph widths that does not keep the game from using it, so its widths are used
   */
  ODD_FONT_DATA: "odd-font-data",

  /**
   * @description
   * A file is not a texture dictionary the game reads, so none of its textures is to be had
   */
  INVALID_DICTIONARY: "invalid-dictionary",

  /**
   * @description
   * A texture dictionary has no texture of the name that was asked for
   */
  MISSING_TEXTURE: "missing-texture",

  /**
   * @description
   * A texture is there and cannot be decoded
   */
  INVALID_TEXTURE: "invalid-texture",

  /**
   * @description
   * A file is not an archive the game reads, so no model in it is to be had
   */
  INVALID_ARCHIVE: "invalid-archive",

  /**
   * @description
   * A file is not a model the game reads, so what it is the model of is not shown
   */
  INVALID_MODEL: "invalid-model",

  /**
   * @description
   * A file is not a collision file the game reads, so the models it has the bounds of stand too near
   */
  INVALID_COLLISION: "invalid-collision",

  /**
   * @description
   * A file is not one of animations the game reads, so no skin stands in a pose of it
   */
  INVALID_ANIMATIONS: "invalid-animations",

  /**
   * @description
   * A line of one of the game's lists cannot be read, so what the line says is not known
   */
  INVALID_LINE: "invalid-line",

  /**
   * @description
   * A custom model has a number a client keeps no custom models under, or is based on a model it cannot be made from
   */
  INVALID_CUSTOM_MODEL: "invalid-custom-model",

  /**
   * @description
   * What was kept of a game was stored in another version of the format than this one reads
   */
  UNSUPPORTED_VERSION: "unsupported-version",

  /**
   * @description
   * What was kept of a game is not what was stored: it does not have the shape of it,
   * or a file of it no longer has the bytes its size and its hash were taken of
   */
  DAMAGED_STORE: "damaged-store",
} as const;

export type TGameProblemCode = (typeof EGameProblemCode)[keyof typeof EGameProblemCode];
