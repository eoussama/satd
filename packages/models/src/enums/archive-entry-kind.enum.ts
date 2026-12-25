/**
 * @description
 * What the files of an archive can be, each named by the extension the game tells it by.
 * The game compares the three bytes after the dot of a name without regard to case, and skips any other extension.
 */
export const EArchiveEntryKind = {
  /**
   * @description
   * A model file
   */
  MODEL: "dff",

  /**
   * @description
   * A texture dictionary
   */
  DICTIONARY: "txd",

  /**
   * @description
   * A collision file, which holds the bounds of the models of a part of the map
   */
  COLLISION: "col",

  /**
   * @description
   * A file that places things on the map
   */
  PLACEMENT: "ipl",

  /**
   * @description
   * The paths of a part of the map
   */
  PATHS: "dat",

  /**
   * @description
   * An animation file
   */
  ANIMATION: "ifp",

  /**
   * @description
   * The recording of a vehicle's drive
   */
  RECORDING: "rrr",

  /**
   * @description
   * A script
   */
  SCRIPT: "scm",
} as const;

export type TArchiveEntryKind = (typeof EArchiveEntryKind)[keyof typeof EArchiveEntryKind];
