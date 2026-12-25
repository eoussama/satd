import type { TAxis } from "../enums/index.ts";
import type { IAxisRect } from "./axis-rect.type.ts";
import type { ISnapCandidate } from "./candidate.type.ts";



/**
 * @description
 * What a rectangle can snap to, laid out once so that every move of the pointer searches it quickly
 */
export interface ISnapTargets {

  /**
   * @description
   * The candidates of each axis, sorted by position.
   * Those at one position stay in the order they were given in.
   */
  readonly candidates: Readonly<Record<TAxis, ReadonlyArray<ISnapCandidate>>>;

  /**
   * @description
   * The rectangles a moved one can be evenly spaced with, as each axis sees them, sorted by where they start on it.
   * Those that start in one place stay in the order they were given in, and a gap is drawn up to the first of them.
   */
  readonly neighbors: Readonly<Record<TAxis, ReadonlyArray<IAxisRect>>>;
}
