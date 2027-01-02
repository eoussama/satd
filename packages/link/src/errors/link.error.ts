import type { TLinkProblem } from "../enums/index.ts";



/**
 * @description
 * Error returned when the screen of a link cannot be had
 */
export class LinkError extends Error {
  override name = "LinkError";

  /**
   * @description
   * What is wrong with the link, for code to tell one problem from another and to say it in the language of whoever reads it
   */
  readonly problem: TLinkProblem;

  /**
   * @description
   * Create the error
   *
   * @param problem - What is wrong with the link
   * @param options - What caused it, nothing unless given
   */
  constructor(problem: TLinkProblem, options?: ErrorOptions) {
    super(`The link could not be opened: ${problem}`, options);

    this.problem = problem;
  }
}
