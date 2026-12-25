/**
 * @description
 * Why the browser did not keep or give back a project
 */
export const EStorageFailure = {

  /**
   * @description
   * The browser keeps nothing: its storage is turned off, as a private window may have it, or does not answer
   */
  UNAVAILABLE: "unavailable",

  /**
   * @description
   * The browser has no room left for what it was asked to keep
   */
  FULL: "full",

  /**
   * @description
   * A newer version of the editor that is open in another window changed the storage, which this one no longer opens
   */
  OUTDATED: "outdated",

  /**
   * @description
   * An older version of the editor that is open in another window keeps the storage from being opened by this one
   */
  BLOCKED: "blocked",

  /**
   * @description
   * What the browser kept is not a project this build reads
   */
  UNREADABLE: "unreadable",

  /**
   * @description
   * The browser keeps the project as it was left somewhere else, later than this window has it: another window
   * changed it, or the browser did not answer as this one opened. Writing over it would lose what was done there.
   */
  ELSEWHERE: "elsewhere",

  /**
   * @description
   * The browser failed for a reason of its own, which its message says
   */
  FAILED: "failed",
} as const;

export type TStorageFailure = (typeof EStorageFailure)[keyof typeof EStorageFailure];
