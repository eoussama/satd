/**
 * @description
 * The shapes of the variables TextDraws are kept in
 */
export const EVariableShape = {
  /**
   * @description
   * One variable for each TextDraw, under its own name: name for a global one,
   * and name[playerid] in an array of MAX_PLAYERS for a per-player one
   */
  NAMED: "named",

  /**
   * @description
   * One array for each scope: array[n] for the global ones,
   * and array[playerid][n] for the per-player ones
   */
  ARRAY: "array",
} as const;

export type TVariableShape = (typeof EVariableShape)[keyof typeof EVariableShape];
