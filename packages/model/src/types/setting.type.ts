import type { EPieceValue, TPieceValueKind, TSettingField } from "../enums/index.ts";
import type { IMemberKey } from "./member.type.ts";
import type { INamedColor } from "./palette.type.ts";
import type { TPieceValue } from "./piece.type.ts";



/**
 * @description
 * What a setting of a prefab is: a color, a text or a number. What is one of a few values is none.
 */
export type TSettingKind = Exclude<TPieceValueKind, typeof EPieceValue.CHOICE>;

/**
 * @description
 * Something of a prefab that each copy can have its own of, under a name. In the prefab it is one value, which everything has that takes it.
 */
export interface ISetting {

  /**
   * @description
   * What tells it from the other settings of the prefab: the word its name gave as it was made. It stays as the setting is given another name.
   */
  readonly id: string;

  /**
   * @description
   * What it is called, which can be any text
   */
  readonly name: string;

  /**
   * @description
   * Whether it is a color, a text or a number
   */
  readonly kind: TSettingKind;

  /**
   * @description
   * What the prefab has it as
   */
  readonly value: TPieceValue;

  /**
   * @description
   * Which color of a palette it follows. It is left out for one that follows none.
   */
  readonly named?: INamedColor;

  /**
   * @description
   * The least it can be, which a number alone has: what all that takes it can be
   */
  readonly min?: number;

  /**
   * @description
   * The most it can be, which a number alone has
   */
  readonly max?: number;
}

/**
 * @description
 * Which settings of the prefab it is in something takes, each by its id, under what it goes by there
 */
export type TSettingLinks<T extends string = TSettingField> = Readonly<Partial<Record<T, string>>>;

/**
 * @description
 * What a copy of a prefab was given for the settings of that, each by the id of the setting. What is not in it is as the prefab has it.
 */
export type TSettingValues = Readonly<Record<string, TPieceValue>>;

/**
 * @description
 * A value a setting has, or something that takes one
 */
export interface ISettingValue {

  /**
   * @description
   * The value: a color, a text or a number
   */
  readonly value: TPieceValue;

  /**
   * @description
   * Which color of a palette it follows, or undefined where it follows none
   */
  readonly named: INamedColor | undefined;
}

/**
 * @description
 * Where a setting can be taken: a field of a TextDraw, or something that is set on what is ready-made, which its group says
 */
export interface ISettingPlace extends IMemberKey {

  /**
   * @description
   * The field of the TextDraw, or what the setting of what is ready-made is called
   */
  readonly field: string;
}

/**
 * @description
 * Something in a prefab that takes a setting of it, with the value it has
 */
export interface ISettingTaker extends ISettingPlace, ISettingValue {

  /**
   * @description
   * The id of the setting
   */
  readonly setting: string;
}

/**
 * @description
 * What a number of a prefab is kept within that is set on each copy
 */
export interface ISettingLimits {

  /**
   * @description
   * The least it can be
   */
  readonly min: number;

  /**
   * @description
   * The most it can be
   */
  readonly max: number;

  /**
   * @description
   * Whether it is a count, and never lies between two numbers
   */
  readonly isWhole: boolean;
}
