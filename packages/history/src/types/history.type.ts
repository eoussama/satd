import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A point of the timeline: a state, and what the step that led to it is called
 *
 * @param T - The type of the state
 */
export interface IHistoryEntry<T> {

  /**
   * @description
   * The state at this point.
   * It is kept by reference and never changed, so it has to be one that nothing else changes either.
   */
  readonly state: T;

  /**
   * @description
   * What the step that led to the state is called, such as "Move".
   * It is null when the step has no label, and when no step led to the state because the history started at it.
   */
  readonly label: TNullable<string>;
}

/**
 * @description
 * A gesture that is open: a change still being made, such as a drag, which ends as one step or as none
 *
 * @param T - The type of the states
 */
export interface IHistoryGesture<T> {

  /**
   * @description
   * The history as it was when the gesture began.
   * Cancelling the gesture goes back to it, and so does committing a gesture that ends where it began.
   */
  readonly origin: IHistory<T>;

  /**
   * @description
   * What the step the gesture makes is called, or null when it has no label
   */
  readonly label: TNullable<string>;
}

/**
 * @description
 * A timeline of states: what came before the present, the present, and what was undone.
 * Its points read in order as the past, then the present, then the future.
 *
 * @param T - The type of the states
 */
export interface IHistory<T> {

  /**
   * @description
   * The points before the present, the oldest first.
   * Undoing goes back to the last of them.
   */
  readonly past: ReadonlyArray<IHistoryEntry<T>>;

  /**
   * @description
   * The point the history is at
   */
  readonly present: IHistoryEntry<T>;

  /**
   * @description
   * The points that were undone, the next one to redo first
   */
  readonly future: ReadonlyArray<IHistoryEntry<T>>;

  /**
   * @description
   * The most steps the history keeps, those before the present and those after it together.
   * A step leads from one point to the next, so the present is not counted, and is never dropped.
   */
  readonly limit: number;

  /**
   * @description
   * The key the step that led to the present was recorded under, for as long as the step takes more changes:
   * a change recorded under the same key becomes part of it.
   * It is null when the next change is a step of its own.
   */
  readonly mergeKey: TNullable<string>;

  /**
   * @description
   * The gesture that is open, or null when none is.
   * From its first change on, the step of the gesture is on the timeline as any other step is.
   */
  readonly gesture: TNullable<IHistoryGesture<T>>;
}
