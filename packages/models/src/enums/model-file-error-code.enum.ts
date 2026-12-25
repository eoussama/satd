/**
 * @description
 * What can be wrong with a file the game keeps its models in, each named after what it lacks
 */
export const EModelFileErrorCode = {
  /**
   * @description
   * The bytes end before something of a known size does, such as a header or a directory
   */
  TRUNCATED: "truncated",

  /**
   * @description
   * A place or a size the bytes hold reaches beyond what holds it, as when a file starts after the end of its archive
   */
  OVERRUN: "overrun",

  /**
   * @description
   * The file does not start as an archive does
   */
  NOT_AN_ARCHIVE: "not-an-archive",

  /**
   * @description
   * The bytes could not be had: the reading of the file failed, or gave another number of bytes than was asked for
   */
  READ_FAILED: "read-failed",
} as const;

export type TModelFileErrorCode = (typeof EModelFileErrorCode)[keyof typeof EModelFileErrorCode];
