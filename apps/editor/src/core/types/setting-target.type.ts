import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, ISetting, ISettingValue, TPieceValue } from "@satd/model";

import type { TShared } from "../properties/mixed.helper.ts";
import type { INumberLimits } from "./number.type.ts";



/**
 * @description
 * How a setting of a prefab that is a number is shown and changed
 */
export interface ISettingNumber extends Required<INumberLimits> {

  /**
   * @description
   * What stands before the number in its field, in a letter: "%"
   */
  readonly label: string;

  /**
   * @description
   * How far one step goes
   */
  readonly step: number;
}

/**
 * @description
 * A setting of a prefab where it is changed: in the prefab itself, whose value is that of everything that takes it, or on the copies that are selected
 */
export interface ISettingTarget {

  /**
   * @description
   * The setting, as the prefab has it
   */
  readonly setting: ISetting;

  /**
   * @description
   * The value it has there, or the mark that the copies do not share one
   */
  readonly value: TShared<TPieceValue>;

  /**
   * @description
   * Which color of a palette it follows there, or null where it follows none or not all of them follow the same
   */
  readonly named: TNullable<INamedColor>;

  /**
   * @description
   * How it is shown and changed where it is a number
   */
  readonly number: ISettingNumber;

  /**
   * @description
   * Whether any of the copies was given it, and does not have it from the prefab. In the prefab itself it is so nowhere.
   */
  readonly isGiven: boolean;

  /**
   * @description
   * Makes the change that gives it another value
   *
   * @param toGiven - Tells what it is given, by what it has
   * @returns The change of the document
   */
  readonly edit: (toGiven: (now: ISettingValue) => ISettingValue) => (document: IDocument) => IDocument;
}
