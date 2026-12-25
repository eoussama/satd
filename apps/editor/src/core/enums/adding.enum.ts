/**
 * @description
 * What becomes of a file whose project is added to those of the browser without being shown
 */
export const EAdding = {

  /**
   * @description
   * The project was added
   */
  ADDED: "added",

  /**
   * @description
   * The browser has the project already, just as the file has it
   */
  PRESENT: "present",

  /**
   * @description
   * The browser has the project already and not as the file has it, and both were left alone
   */
  DIFFERENT: "different",
} as const;

export type TAdding = (typeof EAdding)[keyof typeof EAdding];
