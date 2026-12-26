import type { TNullable } from "@eoussama/core";
import type { IRectangle } from "@satd/layout";
import type { IPoint, IRect } from "@satd/viewport";



/**
 * @description
 * The rectangle the client stores for a TextDraw a player can select, which the cursor is tested against.
 * It is not the box and not the text (docs/rendering/selection.md).
 */
export interface IClickArea {

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;

  /**
   * @description
   * The rectangle, in whole pixels of the game's screen. One that is turned around or has no size is never hit.
   */
  readonly rectangle: IRectangle;
}

/**
 * @description
 * Something a player can select, as the preview has it over the game's screen: where it reacts, and where the keyboard points at it
 */
export interface IPlayZone {

  /**
   * @description
   * The id of its TextDraw
   */
  readonly id: string;

  /**
   * @description
   * What a screen reader calls it: the name of the TextDraw, and what it shows
   */
  readonly label: string;

  /**
   * @description
   * What of its rectangle is on the game's screen, in pixels of that screen. It is the right way around, also for one that is never hit.
   */
  readonly rect: IRect;

  /**
   * @description
   * Whether the cursor can hit it at all: its rectangle has a size and is not turned around
   */
  readonly isHit: boolean;

  /**
   * @description
   * The pixel at which a click names it, or null when there is none: it is never hit, or others that win the click lie over all of it
   */
  readonly place: TNullable<IPoint>;
}

/**
 * @description
 * A click the script was told of
 */
export interface IPlayClick {

  /**
   * @description
   * The id of the TextDraw the click names
   */
  readonly id: string;

  /**
   * @description
   * The callback the script is told with, by the name the exported code has for the TextDraw
   */
  readonly call: string;

  /**
   * @description
   * How many clicks the script was told of one after the other, this one included, which tells two clicks on one TextDraw apart
   */
  readonly count: number;
}
