/**
 * @description
 * Why the screen of a link cannot be had, each named after what is wrong with the link
 */
export const ELinkProblem = {
  /**
   * @description
   * Something of it is missing or was changed, as where a chat cut it off
   */
  DAMAGED: "damaged",

  /**
   * @description
   * It is packed in a form that is not known here, as one of a newer version is
   */
  UNKNOWN_FORM: "unknown-form",

  /**
   * @description
   * It is longer than a link can be, or holds more than a screen can
   */
  TOO_LARGE: "too-large",

  /**
   * @description
   * It is locked, and the password is another one
   */
  WRONG_PASSWORD: "wrong-password",
} as const;

export type TLinkProblem = (typeof ELinkProblem)[keyof typeof ELinkProblem];
