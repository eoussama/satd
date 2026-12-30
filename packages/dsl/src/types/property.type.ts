import type { TNullable } from "@eoussama/core";

import type { TSheetProperty, TSheetPropertyKind } from "../enums/index.ts";
import type { TSheetScalar } from "./scalar.type.ts";



/**
 * @description
 * What a sheet knows of a property: its name, what it takes and where it can stand
 */
export interface ISheetPropertySpec {

  /**
   * @description
   * The name it is written under
   */
  readonly name: TSheetProperty;

  /**
   * @description
   * What each of its values has to be
   */
  readonly kind: TSheetPropertyKind;

  /**
   * @description
   * How many values it takes
   */
  readonly count: number;

  /**
   * @description
   * Whether it can stand in a rule
   */
  readonly rule: boolean;

  /**
   * @description
   * Whether it can stand in a group
   */
  readonly group: boolean;

  /**
   * @description
   * Whether a group gives it to the rules in it. What it says of the group alone, as an id, it does not.
   */
  readonly shared: boolean;
}

/**
 * @description
 * The values of every property, each a list of as many values as the property takes.
 * It is a TextDraw laid out the way a sheet writes one.
 */
export type TSheetFields = Readonly<Record<TSheetProperty, ReadonlyArray<TSheetScalar>>>;

/**
 * @description
 * The values a sheet has read for a TextDraw: for each property, one value for each number it takes.
 * A property, or a number of one, that nobody wrote is not there.
 */
export type TSheetWrittenFields = Readonly<Partial<Record<TSheetProperty, ReadonlyArray<TNullable<TSheetScalar> | undefined>>>>;
