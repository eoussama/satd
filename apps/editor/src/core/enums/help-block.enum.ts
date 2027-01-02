/**
 * @description
 * What a page of the help is made of
 */
export const EHelpBlock = {

  /**
   * @description
   * A paragraph
   */
  SAY: "say",

  /**
   * @description
   * What is to be done, one after the other, each with its number
   */
  LIST: "list",

  /**
   * @description
   * Something good to know beside it
   */
  NOTE: "note",

  /**
   * @description
   * Code, which is the same in every language
   */
  CODE: "code",

  /**
   * @description
   * A button that shows where in the editor something is
   */
  SHOW: "show",

  /**
   * @description
   * A button that does what the page is about
   */
  ACT: "act",
} as const;

/**
 * @description
 * A kind of part of a page of the help
 */
export type THelpBlockKind = (typeof EHelpBlock)[keyof typeof EHelpBlock];
