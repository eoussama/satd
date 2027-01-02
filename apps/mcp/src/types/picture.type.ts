import type { IPart, IReadPicture } from "@satd/picture";



/**
 * @description
 * A part of the screen, in the units of the canvas, which is 640 by 448
 */
export interface IArea {

  /**
   * @description
   * Where it starts across
   */
  readonly x: number;

  /**
   * @description
   * Where it starts down
   */
  readonly y: number;

  /**
   * @description
   * How wide it is
   */
  readonly width: number;

  /**
   * @description
   * How high it is
   */
  readonly height: number;
}

/**
 * @description
 * How large the screen of a player is, in pixels
 */
export interface ISize {

  /**
   * @description
   * How wide it is
   */
  readonly width: number;

  /**
   * @description
   * How high it is
   */
  readonly height: number;
}

/**
 * @description
 * How a screen is painted
 */
export interface IPaintInit extends ISize {

  /**
   * @description
   * What lies behind the TextDraws: a picture, which is stretched over the screen, or nothing for a plain stand-in of a world
   */
  readonly behind?: IReadPicture | undefined;

  /**
   * @description
   * The part of the screen that is wanted, all of it unless given
   */
  readonly area?: IArea | undefined;

  /**
   * @description
   * The same in whole pixels of the screen, for who knows those. It counts before `area`.
   */
  readonly part?: IPart | undefined;
}

/**
 * @description
 * A screen that was painted
 */
export interface IPaintedScreen extends IReadPicture {

  /**
   * @description
   * What is not as a player sees it, and why, each in a sentence
   */
  readonly notes: ReadonlyArray<string>;
}
