/**
 * @description
 * Why a window does not edit the project that it shows
 */
export const EAway = {

  /**
   * @description
   * Another window had the project already as this one opened it
   */
  ELSEWHERE: "elsewhere",

  /**
   * @description
   * Another window took the project over, with everything that was done in this one
   */
  TAKEN: "taken",

  /**
   * @description
   * Another window took the project over, and the last changes made in this one could not be kept before: they are only here
   */
  UNKEPT: "unkept",
} as const;

export type TAway = (typeof EAway)[keyof typeof EAway];
