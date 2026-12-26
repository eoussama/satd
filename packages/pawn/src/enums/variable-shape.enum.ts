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

  /**
   * @description
   * What the script each TextDraw was read from keeps it in, under its own name and declaration, such as
   * cardTD[playerid][0]. A TextDraw that is in no script is kept in the next free place of an array of the script,
   * or in a variable of its own where there is none.
   */
  SCRIPT: "script",
} as const;

export type TVariableShape = (typeof EVariableShape)[keyof typeof EVariableShape];
