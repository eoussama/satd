/**
 * @description
 * A color as Pawn writes it, 0xRRGGBBAA: a whole number from 0 to 0xFFFFFFFF.
 * It is never negative, so opaque white is 4294967295 and not the -1 a 32-bit cell holds.
 */
export type TColor = number;

/**
 * @description
 * The four channels of a color, each a whole number from 0 to 255
 */
export interface IColorChannels {

  /**
   * @description
   * How much red the color has
   */
  readonly red: number;

  /**
   * @description
   * How much green the color has
   */
  readonly green: number;

  /**
   * @description
   * How much blue the color has
   */
  readonly blue: number;

  /**
   * @description
   * How opaque the color is, from 0 for invisible to 255 for solid
   */
  readonly alpha: number;
}
