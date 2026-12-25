/**
 * @description
 * Whether the browser keeps the editor itself, apart from the projects, so that it opens with no network
 */
export const EOfflineStatus = {

  /**
   * @description
   * Nothing is known yet, or nothing is to be: only the editor as it is published is kept
   */
  NONE: "none",

  /**
   * @description
   * The browser keeps the editor, which opens and works with no network
   */
  READY: "ready",

  /**
   * @description
   * The browser did not keep the editor, which opens only with a network
   */
  FAILED: "failed",
} as const;

export type TOfflineStatus = (typeof EOfflineStatus)[keyof typeof EOfflineStatus];
