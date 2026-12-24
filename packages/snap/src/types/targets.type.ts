import type { TAxis } from "../enums/index.ts";
import type { ISnapCandidate } from "./candidate.type.ts";
import type { IRect } from "./rect.type.ts";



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
   * The rectangles a moved one can be evenly spaced with, sorted for each axis by where they start on it
   */
  readonly neighbors: Readonly<Record<TAxis, ReadonlyArray<IRect>>>;
}
