import type { IPoint } from "@satd/viewport";



/**
 * @description
 * Where the pointer is on the game's screen, the two ways it is counted, as the status bar shows it
 */
export interface ICursorReadout {

  /**
   * @description
   * Where the pointer is in canvas units, the game's own: what a script would place a TextDraw at
   */
  readonly units: IPoint;

  /**
   * @description
   * The pixel of the target screen the pointer is on, counted from the top left one, which is (0, 0)
   */
  readonly pixels: IPoint;

  /**
   * @description
   * How many decimals the canvas units are worth showing with at the zoom: enough to tell one screen pixel from the next
   */
  readonly decimals: number;
}
