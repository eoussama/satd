import type { TNullable } from "@eoussama/core";

import type { ILineProblem } from "./line-problem.type.ts";



/**
 * @description
 * What the line of a vehicle in data/handling.cfg gives a preview, each by its place in the line.
 * See "The handling line" in docs/models.md.
 */
export interface IVehicleHandling {

  /**
   * @description
   * The suspension force, the 22nd value of the line
   */
  readonly suspensionForce: number;

  /**
   * @description
   * The upper limit of the suspension, the 25th value
   */
  readonly suspensionUpperLimit: number;

  /**
   * @description
   * The lower limit of the suspension, the 26th value
   */
  readonly suspensionLowerLimit: number;

  /**
   * @description
   * The model flags, the 32nd value, which the line writes in hexadecimal
   */
  readonly modelFlags: number;

  /**
   * @description
   * The handling flags, the 33rd value, which the line writes in hexadecimal
   */
  readonly handlingFlags: number;
}

/**
 * @description
 * A line of the handling file that belongs to a vehicle, as far as a preview needs it.
 * A value is null when the line stops before it, or when a flag is no hexadecimal number:
 * the game then keeps what it had for the vehicle.
 */
export type THandlingLine = { readonly [TKey in keyof IVehicleHandling]: TNullable<IVehicleHandling[TKey]> } & {

  /**
   * @description
   * What the line starts with, which is the handling name of its vehicle or a longer word that starts with it
   */
  readonly name: string;
};

/**
 * @description
 * What the game's handling file holds for a preview
 */
export interface IHandlingFile {

  /**
   * @description
   * The lines of the vehicles, in the order of the file
   */
  readonly lines: ReadonlyArray<THandlingLine>;

  /**
   * @description
   * What is wrong with lines of the file, each of which gave less than it should
   */
  readonly problems: ReadonlyArray<ILineProblem>;
}
