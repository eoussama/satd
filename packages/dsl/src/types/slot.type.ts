import type { TNullable } from "@eoussama/core";

import type { ISheetChange } from "./edit.type.ts";
import type { ISheetGroup } from "./outline.type.ts";
import type { ISheetRange } from "./range.type.ts";



/**
 * @description
 * Where a rule goes in the text: after a block, before one, right in a group that has none, or at the end of a text that has none
 */
export interface ISheetSlot {

  /**
   * @description
   * The block it is written after, when a TextDraw stands before it in the order
   */
  readonly after: TNullable<ISheetRange>;

  /**
   * @description
   * The block it is written before, when it is the first in the order
   */
  readonly before: TNullable<ISheetRange>;

  /**
   * @description
   * The group it is written in when nothing stands there that it could go after or before, which is none unless given
   */
  readonly within?: TNullable<ISheetGroup>;
}

/**
 * @description
 * A rule as it is taken out of a text: what to take out, and the rule as it was written
 */
export interface ISheetRemoval {

  /**
   * @description
   * What goes: the rule, the comment lines right above it and one of the blank lines around it
   */
  readonly change: ISheetChange;

  /**
   * @description
   * The rule with the comment lines right above it, as they are written, from the start of the first line
   */
  readonly text: string;
}
