import type { ISheetRange } from "./range.type.ts";



/**
 * @description
 * What a text of a sheet reads as
 */
export interface ISheetText {

  /**
   * @description
   * Where the text ends: after its closing quote, or at the end of its line when it has none
   */
  readonly end: number;

  /**
   * @description
   * The characters it holds
   */
  readonly value: string;

  /**
   * @description
   * Whether it has a closing quote
   */
  readonly closed: boolean;

  /**
   * @description
   * Where a backslash stands before something that is no escape
   */
  readonly invalid: ReadonlyArray<ISheetRange>;
}
