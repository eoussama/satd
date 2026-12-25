/**
 * @description
 * Whether the archives of the user's game can be read now. They are close to a gigabyte together, so they are never
 * copied: the browser reads them where they lie, for as long as it has a way to them.
 */
export const EArchiveReach = {

  /**
   * @description
   * The folder was read by a version of the editor that did not look for them. It has to be read again.
   */
  UNREAD: "unread",

  /**
   * @description
   * The folder that was read has no archive a model preview is made from
   */
  NONE: "none",

  /**
   * @description
   * The browser has no way to them until the user hands the folder over again, or lets the editor into it again.
   * What was taken out of them before is kept, and is all there is.
   */
  AWAY: "away",

  /**
   * @description
   * They can be read, until the window is closed
   */
  AT_HAND: "at-hand",
} as const;

export type TArchiveReach = (typeof EArchiveReach)[keyof typeof EArchiveReach];
