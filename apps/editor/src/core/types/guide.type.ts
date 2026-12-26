import type { TNullable } from "@eoussama/core";
import type { IGuide, TAxis } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { IGuides } from "./move.type.ts";



/**
 * @description
 * A guide as a project is saved with it: which way it runs and where it is, in canvas units.
 * What tells it from the others is made anew each time the project is read.
 */
export type TSavedGuide = Pick<IGuide, "axis" | "position">;

/**
 * @description
 * A guide that shows somewhere else than the document has it, or that the document does not have yet
 */
export interface IMovedGuide {

  /**
   * @description
   * The id of the guide, or null for one that is not made yet
   */
  readonly id: TNullable<string>;

  /**
   * @description
   * The axis it is on. One on the x axis stands upright.
   */
  readonly axis: TAxis;

  /**
   * @description
   * Where it shows, in canvas units
   */
  readonly position: number;

  /**
   * @description
   * Whether there is no such guide once it is let go of where the pointer is: over the ruler it comes from, or off the canvas
   */
  readonly isLost: boolean;

  /**
   * @description
   * Where the pointer is that moves it, in CSS pixels from the corner of the stage, or null when no pointer does
   */
  readonly pointer: TNullable<IPoint>;
}

/**
 * @description
 * Where a drag takes a guide
 */
export interface IGuidePlace {

  /**
   * @description
   * The place, in canvas units
   */
  readonly position: number;

  /**
   * @description
   * What to draw to show what it caught on, or null when it caught on nothing but a whole unit
   */
  readonly guides: TNullable<IGuides>;
}
