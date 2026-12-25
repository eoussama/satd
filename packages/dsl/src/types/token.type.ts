import type { TNullable } from "@eoussama/core";

import type { TSheetTokenKind } from "../enums/index.ts";
import type { ISheetProblem } from "./problem.type.ts";
import type { ISheetRange } from "./range.type.ts";



/**
 * @description
 * One piece of a sheet, and where it stands
 */
export interface ISheetToken extends ISheetRange {

  /**
   * @description
   * What kind of piece it is
   */
  readonly kind: TSheetTokenKind;

  /**
   * @description
   * The line it starts on, counted from 1
   */
  readonly line: number;

  /**
   * @description
   * The column it starts at, in UTF-16 code units from 1
   */
  readonly column: number;

  /**
   * @description
   * Whether a line ends between it and the piece before it, comments left aside.
   * It is true of the first piece of a sheet. A line that ends inside a comment does not count.
   */
  readonly breaks: boolean;

  /**
   * @description
   * What the piece holds once it is read: the characters of a text, the number of a number, the color of a color.
   * It is null for every other piece.
   */
  readonly value: TNullable<string | number>;
}

/**
 * @description
 * A sheet taken apart into its pieces
 */
export interface ISheetTokens {

  /**
   * @description
   * The pieces in the order they stand in the text, comments among them
   */
  readonly tokens: ReadonlyArray<ISheetToken>;

  /**
   * @description
   * What is wrong with the text as far as its pieces tell
   */
  readonly problems: ReadonlyArray<ISheetProblem>;
}
