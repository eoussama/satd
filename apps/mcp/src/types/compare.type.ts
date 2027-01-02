import type { IReadPicture } from "@satd/picture";

import type { IArea } from "./picture.type.ts";



/**
 * @description
 * How close one TextDraw, or one thing that comes ready-made, is to what the picture has in its place
 */
export interface ICompared {

  /**
   * @description
   * What it is called
   */
  readonly name: string;

  /**
   * @description
   * Where it is on the canvas
   */
  readonly area: IArea;

  /**
   * @description
   * How close it is, from 0 to 1
   */
  readonly score: number;

  /**
   * @description
   * What to change for it to be closer, none where it is right
   */
  readonly hints: ReadonlyArray<string>;
}

/**
 * @description
 * What came of holding a screen against a picture
 */
export interface IComparison {

  /**
   * @description
   * How close the screen is as a whole, from 0 to 100
   */
  readonly score: number;

  /**
   * @description
   * Everything that was looked at, what is farthest off first
   */
  readonly compared: ReadonlyArray<ICompared>;

  /**
   * @description
   * The picture and the screen beside one another, with a frame around each thing that is off
   */
  readonly picture: IReadPicture;

  /**
   * @description
   * Whether the screen is under the picture there, and not at the right of it
   */
  readonly isStacked: boolean;
}
