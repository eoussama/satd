/**
 * @description
 * What a tab says of its project beside its name, the worst first
 */
export const ETabMark = {
  /**
   * @description
   * Another window has the project
   */
  AWAY: "away",

  /**
   * @description
   * The browser could not keep the project as it is now, and no file has it
   */
  UNKEPT: "unkept",

  /**
   * @description
   * The file of the project does not have its last changes
   */
  BEHIND: "behind",
} as const;

/**
 * @description
 * Type of what a tab says of its project beside its name
 */
export type TTabMark = typeof ETabMark[keyof typeof ETabMark];
