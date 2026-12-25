import type { TNonEmptyArray } from "@eoussama/core";

import type { IParseProblem } from "../types/index.ts";



/**
 * @description
 * Error returned when what a document is read from, a text or a value, is not a document
 */
export class DocumentError extends Error {
  override name = "DocumentError";

  /**
   * @description
   * Everything wrong with what was read, in the order it was found
   */
  readonly problems: Readonly<TNonEmptyArray<IParseProblem>>;

  /**
   * @description
   * Create the error, with a message that tells the first problem and counts the others
   *
   * @param problems - Everything wrong with what was read, in the order it was found
   */
  constructor(problems: Readonly<TNonEmptyArray<IParseProblem>>) {
    const [first, ...others] = problems;
    const place = first.path === "" ? "" : `${first.path}: `;
    const rest = others.length === 0 ? "" : `, and ${others.length} more`;

    super(`The document cannot be read. ${place}${first.message}${rest}`);

    this.problems = problems;
  }
}
