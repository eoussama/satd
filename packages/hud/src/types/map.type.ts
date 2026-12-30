import type { IRectangle } from "@satd/layout";
import type { IVector2 } from "@satd/model";



/**
 * @description
 * How large the map is drawn: the pixels one of its units takes, and how many units it has
 */
export interface IMapScale {

  /**
   * @description
   * How many pixels a unit takes across
   */
  readonly x: number;

  /**
   * @description
   * How many pixels a unit takes down
   */
  readonly y: number;

  /**
   * @description
   * How many units wide the map is
   */
  readonly width: number;

  /**
   * @description
   * How many units tall the map is
   */
  readonly height: number;
}

/**
 * @description
 * Where the map is on a screen, and each thing that lies over it, in pixels.
 * An edge lies between pixels as the game puts it, and nothing is rounded but the sizes of the letter and of the arrow.
 */
export interface IMapLayout {

  /**
   * @description
   * The rectangle of the map itself
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The middle of the map, where the player is
   */
  readonly center: IVector2;

  /**
   * @description
   * The corners of what shows of the map: an ellipse in its rectangle, made of straight pieces.
   * They go around it once, from its right end down.
   */
  readonly outline: ReadonlyArray<IVector2>;

  /**
   * @description
   * The rectangle the ring is drawn in, which reaches past the map on every side
   */
  readonly ring: IRectangle;

  /**
   * @description
   * The four pieces the ring is drawn in, the upper left one first. Each goes from a corner of the ring to the middle of the map,
   * and is turned around where it goes from the right or from below, so that the one texture there is shows mirrored.
   */
  readonly quarters: ReadonlyArray<IRectangle>;

  /**
   * @description
   * The rectangle of the letter N, which lies on the edge of the map in the direction of north
   */
  readonly north: IRectangle;

  /**
   * @description
   * The rectangle of the arrow of the player, who faces away from the camera. It is turned around across, as the game draws it mirrored.
   */
  readonly arrow: IRectangle;
}
