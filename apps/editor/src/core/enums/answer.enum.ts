/**
 * @description
 * What the user can answer a question the editor asks before doing something
 */
export const EAnswer = {

  /**
   * @description
   * Go ahead
   */
  CONFIRM: "confirm",

  /**
   * @description
   * Go ahead the other way the question offers, such as without saving first
   */
  ALTERNATIVE: "alternative",

  /**
   * @description
   * Do nothing, which is also what closing the question answers
   */
  CANCEL: "cancel",
} as const;

export type TAnswer = (typeof EAnswer)[keyof typeof EAnswer];
