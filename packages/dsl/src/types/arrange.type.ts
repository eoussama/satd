import type { TNullable } from "@eoussama/core";
import type { EMemberKind } from "@satd/model";

import type { ISheetChange } from "./edit.type.ts";
import type { ISheetOutline } from "./outline.type.ts";



/**
 * @description
 * A TextDraw where it is to stand in a text
 */
export interface ISheetPlannedRule {

  /**
   * @description
   * What tells it from a group
   */
  readonly kind: typeof EMemberKind.TEXTDRAW;

  /**
   * @description
   * The rule that is written for it, as its place among the rules of the outline, or null for one that is to be added
   */
  readonly from: TNullable<number>;

  /**
   * @description
   * Its name, which one that is added is written under
   */
  readonly name: string;
}

/**
 * @description
 * A group where it is to stand in a text, with what is to stand in it
 */
export interface ISheetPlannedGroup {

  /**
   * @description
   * What tells it from a TextDraw
   */
  readonly kind: typeof EMemberKind.GROUP;

  /**
   * @description
   * The group that is written for it, as its place among the groups of the outline, or null for one that is to be added
   */
  readonly from: TNullable<number>;

  /**
   * @description
   * Its id
   */
  readonly id: string;

  /**
   * @description
   * Its name, which is empty for one that has none
   */
  readonly name: string;

  /**
   * @description
   * What is to stand right in it, in its order
   */
  readonly members: ReadonlyArray<TSheetPlanned>;
}

/**
 * @description
 * What is to stand in a text, or in a group of it
 */
export type TSheetPlanned = ISheetPlannedGroup | ISheetPlannedRule;

/**
 * @description
 * A text after its rules and its groups were put where they are to stand
 */
export interface ISheetArranged {

  /**
   * @description
   * The new text
   */
  readonly source: string;

  /**
   * @description
   * What was replaced in the old one, in its order, no two touching
   */
  readonly changes: ReadonlyArray<ISheetChange>;

  /**
   * @description
   * The ids of the groups that were given a line that says their id, as their name gives them another
   */
  readonly identified: ReadonlyArray<string>;
}

/**
 * @description
 * What whoever has a text arranged knows of it already
 */
export interface ISheetKnown {

  /**
   * @description
   * The outline of the text
   */
  readonly outline?: ISheetOutline;

  /**
   * @description
   * The places among the rules of the ones that were moved
   */
  readonly touched?: ReadonlySet<number>;

  /**
   * @description
   * What the text indents by
   */
  readonly unit?: string;
}
