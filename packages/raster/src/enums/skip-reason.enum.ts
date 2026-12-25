/**
 * @description
 * Why a command of a display list was not painted
 */
export const ESkipReason = {
  /**
   * @description
   * No texture was handed in under the name the command uses
   */
  MISSING_TEXTURE: "missing-texture",

  /**
   * @description
   * The texture that was handed in cannot be read: a side of it is not a whole number from 1 up,
   * or it holds fewer bytes than its size takes
   */
  UNREADABLE_TEXTURE: "unreadable-texture",
} as const;

export type TSkipReason = (typeof ESkipReason)[keyof typeof ESkipReason];
