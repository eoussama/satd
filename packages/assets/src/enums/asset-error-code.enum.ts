/**
 * @description
 * What can be wrong with a game file or with a texture, each named after what it lacks
 */
export const EAssetErrorCode = {
  /**
   * @description
   * The bytes end before something of a known size does, such as a header or the bytes a decoder is given for a level.
   * A level of a texture that is shorter than its layout takes is not this: the game reads what is there.
   */
  TRUNCATED: "truncated",

  /**
   * @description
   * A size the bytes hold reaches beyond what holds it, as when a chunk says it is longer than the chunk it is in
   */
  OVERRUN: "overrun",

  /**
   * @description
   * A chunk that has to be there is not
   */
  MISSING_CHUNK: "missing-chunk",

  /**
   * @description
   * A chunk was written by a RenderWare older than 3.4.0.0, or newer than the game's own, 3.6.0.3.
   * The game refuses it.
   */
  UNSUPPORTED_VERSION: "unsupported-version",

  /**
   * @description
   * The file does not start with a texture dictionary
   */
  NOT_A_DICTIONARY: "not-a-dictionary",

  /**
   * @description
   * A texture was written for a platform other than Direct3D 9.
   * The game refuses it, and with it the whole dictionary.
   */
  UNSUPPORTED_PLATFORM: "unsupported-platform",

  /**
   * @description
   * A width or a height is not a whole number from 1 to 16384
   */
  INVALID_SIZE: "invalid-size",

  /**
   * @description
   * A texture does not have the level that was asked for.
   * The level at full size is never missing: the game shows a texture whose file holds no level, blank.
   */
  MISSING_LEVEL: "missing-level",

  /**
   * @description
   * The header of a texture names no layout the game reads: its fields contradict each other,
   * or name one the game refuses, such as a 4-bit palette.
   * The game gives up the whole dictionary for such a texture, so a dictionary that holds one is not read.
   * A texture that is read can still have no layout to decode: one whose format only the graphics card knows,
   * such as one flagged as compressed in a format that is not DXT.
   */
  UNSUPPORTED_FORMAT: "unsupported-format",

  /**
   * @description
   * There is not the memory to hold the pixels of a level. A few bytes are enough for a header that names
   * the largest size there is, whose pixels take a gigabyte.
   */
  OUT_OF_MEMORY: "out-of-memory",
} as const;

export type TAssetErrorCode = (typeof EAssetErrorCode)[keyof typeof EAssetErrorCode];
