/**
 * @description
 * What can be wrong with a file the game keeps its models in, each named after what it lacks
 */
export const EModelFileErrorCode = {
  /**
   * @description
   * The bytes end before something of a known size does, such as a header, a directory,
   * or as many values as a count before them announces
   */
  TRUNCATED: "truncated",

  /**
   * @description
   * A place or a size the bytes hold reaches beyond what holds it, as when a chunk says it is longer than the chunk
   * it is in, or a file starts after the end of its archive
   */
  OVERRUN: "overrun",

  /**
   * @description
   * A chunk that has to be there is not
   */
  MISSING_CHUNK: "missing-chunk",

  /**
   * @description
   * A chunk was written by a RenderWare older than 3.4.0.0, or newer than the game's own, 3.6.0.3,
   * or holds a version of its own that the engine does not read. The game refuses it.
   */
  UNSUPPORTED_VERSION: "unsupported-version",

  /**
   * @description
   * A count is one the engine refuses whatever follows it, such as a clump with no frame
   * or a geometry of 65,536 vertices, one that is below 0, or that of an archive with more files than any game has
   */
  INVALID_COUNT: "invalid-count",

  /**
   * @description
   * A number that names one thing of a list names none of it, or one it may not name:
   * a vertex or a material a geometry does not have, or a parent that does not come before its child
   */
  INVALID_INDEX: "invalid-index",

  /**
   * @description
   * A geometry is in a form a preview does not draw: its vertices are kept as one graphics card takes them,
   * it holds no positions for them, or its meshes are neither triangle lists nor triangle strips,
   * or are drawn without their indices
   */
  UNSUPPORTED_GEOMETRY: "unsupported-geometry",

  /**
   * @description
   * The file does not start as an archive does
   */
  NOT_AN_ARCHIVE: "not-an-archive",

  /**
   * @description
   * The file does not start as an animation file of San Andreas does
   */
  NOT_ANIMATIONS: "not-animations",

  /**
   * @description
   * The bytes could not be had: the reading of the file failed, or gave another number of bytes than was asked for
   */
  READ_FAILED: "read-failed",
} as const;

export type TModelFileErrorCode = (typeof EModelFileErrorCode)[keyof typeof EModelFileErrorCode];
