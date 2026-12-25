import type { TNullable } from "@eoussama/core";
import type { ITextDraw, IVector2 } from "@satd/model";
import type { ISnapGap, ISnapLine, ISnapOptions, ISnapTargets } from "@satd/snap";
import type { IRect } from "@satd/viewport";



/**
 * @description
 * What something that is dragged can catch on, and how: what the settings and the view say of snapping at that moment
 */
export interface ISnapping {

  /**
   * @description
   * What there is to catch on, laid out once for a drag
   */
  readonly targets: ISnapTargets;

  /**
   * @description
   * How near something has to come, and the grid when things catch on it
   */
  readonly options: ISnapOptions;
}

/**
 * @description
 * What is drawn to show what a drag caught on, in world units
 */
export interface IGuides {

  /**
   * @description
   * The lines something lies on: the edges and the middles of the screen and of the other TextDraws
   */
  readonly lines: ReadonlyArray<ISnapLine>;

  /**
   * @description
   * The gaps that are as wide as each other
   */
  readonly gaps: ReadonlyArray<ISnapGap>;
}

/**
 * @description
 * What is moved by a drag, as it was when the drag began
 */
export interface IMoveSubject {

  /**
   * @description
   * The rectangle around all of it that shows, in world units, which is what catches on something
   */
  readonly rect: IRect;

  /**
   * @description
   * The TextDraw the pointer took hold of, whose position comes out round. The others keep their distance from it.
   */
  readonly lead: ITextDraw;
}

/**
 * @description
 * Where a drag takes what it moves
 */
export interface IMove {

  /**
   * @description
   * How far everything goes, in canvas units
   */
  readonly offset: IVector2;

  /**
   * @description
   * What to draw to show what it caught on, or null when it caught on nothing
   */
  readonly guides: TNullable<IGuides>;
}
