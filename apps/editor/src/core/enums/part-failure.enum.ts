/**
 * @description
 * Why a part of the editor that is loaded once it is asked for could not be
 */
export const EPartFailure = {

  /**
   * @description
   * It did not arrive. It may the next time.
   */
  UNREACHED: "unreached",

  /**
   * @description
   * It did not arrive once, and the browser does not ask for it again for as long as the page is open, though the server has it.
   * Safari and Firefox go on with what they heard the first time.
   */
  HELD: "held",

  /**
   * @description
   * It is gone for good: a new version of the editor was published since this one was opened
   */
  REPLACED: "replaced",
} as const;

export type TPartFailure = (typeof EPartFailure)[keyof typeof EPartFailure];
