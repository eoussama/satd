import type { EPawnValue } from "../enums/index.ts";
import type { IPawnToken } from "./token.type.ts";



/**
 * @description
 * A number an expression comes to
 */
export interface IPawnNumber {

  /**
   * @description
   * Whether the number is a whole number or a float
   */
  readonly kind: typeof EPawnValue.CELL | typeof EPawnValue.FLOAT;

  /**
   * @description
   * The number: a whole number from -2147483648 to 2147483647, or a float32
   */
  readonly value: number;

  /**
   * @description
   * Whether the number has a tag: a float has the one of floats, and a whole number may have one of its own, as
   * true, bool:1 and the members of an enum with a name do. A whole number without one is made the float of the
   * same size where a float is taken, and one with a tag of its own is passed as its bits.
   */
  readonly isTagged: boolean;
}

/**
 * @description
 * A string an expression comes to
 */
export interface IPawnString {

  /**
   * @description
   * What tells it from a number
   */
  readonly kind: typeof EPawnValue.STRING;

  /**
   * @description
   * The bytes of the string
   */
  readonly bytes: ReadonlyArray<number>;
}

/**
 * @description
 * What an expression comes to when its value can be read from the code alone
 */
export type TPawnResult = IPawnNumber | IPawnString;

/**
 * @description
 * A name the code gives a value to: a #define without parameters, a const or a member of an enum
 */
export interface IPawnConstant {

  /**
   * @description
   * The expression the name stands for, which is worked out where the name is used
   */
  readonly tokens: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * Whether the name is a #define, which the compiler replaces by its text before it reads anything else
   */
  readonly isMacro: boolean;
}

/**
 * @description
 * The names a piece of code gives values to, each with what it stands for
 */
export type TPawnConstants = ReadonlyMap<string, IPawnConstant>;
