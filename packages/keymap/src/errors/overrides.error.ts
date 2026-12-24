import type { TNonEmptyArray } from "@eoussama/core";

import type { IOverridesProblem } from "../types/index.ts";



/**
 * @description
 * Error returned when the text the user's own shortcuts are read from is not what they are saved as
 */
export class OverridesError extends Error {
  override name = "OverridesError";

  /**
   * @description
   * Everything wrong with the text, in the order it was found
   */
  readonly problems: Readonly<TNonEmptyArray<IOverridesProblem>>;

  /**
   * @description
   * Create the error, with a message that tells the first problem and counts the others
   *
   * @param problems - Everything wrong with the text, in the order it was found
   */
  constructor(problems: Readonly<TNonEmptyArray<IOverridesProblem>>) {
    const [first, ...others] = problems;
    const place = first.path === "" ? "" : `${first.path}: `;
    const rest = others.length === 0 ? "" : `, and ${others.length} more`;

    super(`The shortcuts cannot be read. ${place}${first.message}${rest}`);

    this.problems = problems;
  }
}
