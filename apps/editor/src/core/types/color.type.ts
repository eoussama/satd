import type { TColor } from "@satd/model";



/**
 * @description
 * A color the way a picker shows it: by its hue, how saturated and how bright it is, and how opaque
 */
export interface IHsvColor {

  /**
   * @description
   * The hue, in degrees around the color wheel, from 0 to 360
   */
  readonly hue: number;

  /**
   * @description
   * How saturated the color is, from 0 for gray to 1 for the pure hue
   */
  readonly saturation: number;

  /**
   * @description
   * How bright the color is, from 0 for black to 1
   */
  readonly value: number;

  /**
   * @description
   * How opaque the color is, from 0 for invisible to 255 for solid, as the game counts it
   */
  readonly alpha: number;
}

/**
 * @description
 * A color a picker offers at a click, under what it is
 */
export interface ISwatch {

  /**
   * @description
   * What the color is, such as the color a TextDraw's text starts with
   */
  readonly title: string;

  /**
   * @description
   * The color
   */
  readonly color: TColor;
}
