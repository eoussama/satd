import type { TPawnTokenKind } from "../enums/index.ts";
import type { IPawnLocatedIssue, IPawnRange } from "./issue.type.ts";



/**
 * @description
 * One piece of Pawn code, and where it stands
 */
export interface IPawnToken extends IPawnRange {

  /**
   * @description
   * What kind of piece it is
   */
  readonly kind: TPawnTokenKind;

  /**
   * @description
   * The piece as written
   */
  readonly text: string;

  /**
   * @description
   * The line it starts on, counted from 0.
   * Lines joined by a backslash count as one, which is how the compiler reads them.
   */
  readonly line: number;
}

/**
 * @description
 * Pawn code taken apart into its pieces
 */
export interface IPawnTokens {

  /**
   * @description
   * The pieces, in the order they stand in the code
   */
  readonly tokens: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * What is wrong with the code as far as its pieces tell: a comment or a string that is never closed
   */
  readonly issues: ReadonlyArray<IPawnLocatedIssue>;
}
