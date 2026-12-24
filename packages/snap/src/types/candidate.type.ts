import type { TNullable } from "@eoussama/core";

import type { TAxis, TSnapSource } from "../enums/index.ts";



/**
 * @description
 * A candidate: a line a moved or resized rectangle can snap to, which remembers what it came from
 */
export interface ISnapCandidate {

  /**
   * @description
   * The axis its position is on.
   * A candidate on the x axis stands upright, at an x, and a rectangle snaps to it sideways.
   */
  readonly axis: TAxis;

  /**
   * @description
   * Where it is on its axis
   */
  readonly position: number;

  /**
   * @description
   * Where what it came from starts on the other axis, or null for a guide, which has no ends
   */
  readonly start: TNullable<number>;

  /**
   * @description
   * Where what it came from ends on the other axis, or null for a guide, which has no ends
   */
  readonly end: TNullable<number>;

  /**
   * @description
   * What it came from
   */
  readonly source: TSnapSource;

  /**
   * @description
   * The id of the rectangle or the guide it came from, or null for the frame, which has none
   */
  readonly id: TNullable<string>;
}
