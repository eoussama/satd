import type { TNonEmptyArray } from "@eoussama/core";

import type { IFontDataProblem } from "../types/index.ts";

import { isNil } from "@eoussama/core";



/**
 * @description
 * Error returned when a file is not a fonts.dat the game could read two whole tables from
 */
export class FontDataError extends Error {
  override name = "FontDataError";

  /**
   * @description
   * Everything wrong with the file, in the order it was found
   */
  readonly problems: Readonly<TNonEmptyArray<IFontDataProblem>>;

  /**
   * @description
   * Create the error, with a message that tells the first problem and counts the others
   *
   * @param problems - Everything wrong with the file, in the order it was found
   */
  constructor(problems: Readonly<TNonEmptyArray<IFontDataProblem>>) {
    const [first, ...others] = problems;
    const place = isNil(first.line) ? "" : `Line ${first.line}: `;
    const rest = others.length === 0 ? "" : `, and ${others.length} more`;

    super(`The font data cannot be read. ${place}${first.message}${rest}`);

    this.problems = problems;
  }
}
