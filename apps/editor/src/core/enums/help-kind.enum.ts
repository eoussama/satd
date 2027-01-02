/**
 * @description
 * What kinds of things the help has to read
 */
export const EHelpKind = {

  /**
   * @description
   * Something to do along with it, a step at a time
   */
  TUTORIAL: "tutorial",

  /**
   * @description
   * What one part of the editor is for and how it is used
   */
  GUIDE: "guide",

  /**
   * @description
   * A question with its answer
   */
  QUESTION: "question",
} as const;

/**
 * @description
 * The kind of something the help has to read
 */
export type THelpKind = (typeof EHelpKind)[keyof typeof EHelpKind];
