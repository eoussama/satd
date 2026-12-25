/**
 * @description
 * How what the status bar says of the saving is to be taken, which decides its mark and its color
 */
export const ESaveTone = {

  /**
   * @description
   * Everything is where it should be
   */
  DONE: "done",

  /**
   * @description
   * Something is being written
   */
  BUSY: "busy",

  /**
   * @description
   * The file of the project does not have its last changes, which the browser still keeps
   */
  BEHIND: "behind",

  /**
   * @description
   * The project is kept nowhere but in the window
   */
  FAILED: "failed",
} as const;

export type TSaveTone = (typeof ESaveTone)[keyof typeof ESaveTone];
