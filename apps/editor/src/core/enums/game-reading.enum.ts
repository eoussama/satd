/**
 * @description
 * What a listing of the game's files is read for
 */
export const EGameReading = {

  /**
   * @description
   * The files take the place of everything that was kept of the game: nothing of another folder is left
   */
  REPLACE: "replace",

  /**
   * @description
   * The folder is read again: each file is held against the one that was kept, the ones that changed take its place,
   * and what the folder no longer has stays as it was kept
   */
  REFRESH: "refresh",
} as const;

export type TGameReading = (typeof EGameReading)[keyof typeof EGameReading];
