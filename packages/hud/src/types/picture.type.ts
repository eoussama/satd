import type { ISurface } from "@satd/raster";

import type { THudPart } from "../enums/index.ts";



/**
 * @description
 * A part of what the game shows over a screen as it is painted: the pixels it takes, and where they are.
 * It is as small as the part, and starts on a whole pixel of the screen.
 */
export interface IHudPicture {

  /**
   * @description
   * The part it is of
   */
  readonly part: THudPart;

  /**
   * @description
   * The column of the screen its left edge is at
   */
  readonly left: number;

  /**
   * @description
   * The row of the screen its top edge is at
   */
  readonly top: number;

  /**
   * @description
   * Its pixels, which hide as much of what lies behind as the part does
   */
  readonly surface: ISurface;
}
