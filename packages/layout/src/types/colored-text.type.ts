import type { TNullable } from "@eoussama/core";

import type { TColoringProblem } from "../enums/index.ts";
import type { ITextShade } from "./text-shade.type.ts";



/**
 * @description
 * A text of which a part was given a color, or what kept it from that
 */
export interface IColoredText {

  /**
   * @description
   * The text, which is what it was where there is a problem
   */
  readonly text: string;

  /**
   * @description
   * Where the part starts in it, in UTF-16 code units from 0. The tokens that give it its color stand before that.
   */
  readonly start: number;

  /**
   * @description
   * Where the part ends in it
   */
  readonly end: number;

  /**
   * @description
   * What the first letters outside of the part turned to whose color no token can write, or null where every letter has the color it had
   */
  readonly rest: TNullable<ITextShade>;

  /**
   * @description
   * Whether a letter outside of the part has another color than it had for the line it is on, and not for what the rest turned to:
   * the game has not every lighter color where a line starts
   */
  readonly hasStrays: boolean;

  /**
   * @description
   * What kept the part from its color, or null when it has it
   */
  readonly problem: TNullable<TColoringProblem>;

  /**
   * @description
   * How many bytes the text has, or would have where it is too long for that
   */
  readonly length: number;
}
