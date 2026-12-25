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
} as const;

export type TGameProblemCode = (typeof EGameProblemCode)[keyof typeof EGameProblemCode];
