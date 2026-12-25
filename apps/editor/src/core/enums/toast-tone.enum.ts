/**
 * @description
 * What a toast is for, which decides how it looks, how it is announced and how long it stays
 */
export const EToastTone = {

  /**
   * @description
   * Something was done, which goes away by itself after a moment
   */
  INFO: "info",

  /**
   * @description
   * Something could not be done, which stays until it is dismissed
   */
  ERROR: "error",
} as const;

export type TToastTone = (typeof EToastTone)[keyof typeof EToastTone];
