import type { IHistory, IRecordOptions } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { DEFAULT_HISTORY_LIMIT } from "../consts/index.ts";



/**
 * @description
 * Create a history that starts at a state, with nothing to undo or redo.
 * The limit counts whole steps: a fraction of one is dropped, and a limit below 0 or that is not a number keeps no step.
 * A limit of Infinity keeps every step.
 *
 * @param state - The state the history starts at
 * @param limit - The most steps the history keeps
 * @returns The history
 */
export function createHistory<T>(state: T, limit: number = DEFAULT_HISTORY_LIMIT): IHistory<T> {
  return {
    past: [],
    present: { state, label: null },
    future: [],
    limit: limit >= 0 ? Math.floor(limit) : 0,
  };
}

/**
 * @description
 * Record a new state as a step after the present.
 * The steps that were undone are forgotten, and the oldest step is dropped when the history would hold more than its limit.
 * Recording the state the history is already at changes nothing.
 *
 * @param history - The history to record in
 * @param state - The new state
 * @param options - What the step is called
 * @returns The history at the new state, or the same history when the state is the present one
 */
export function record<T>(history: IHistory<T>, state: T, options: IRecordOptions = {}): IHistory<T> {
  const { label = null } = options;

  if (Object.is(state, history.present.state)) {
    return history;
  }

  const past = [...history.past, history.present];

  return {
    past: past.slice(Math.max(0, past.length - history.limit)),
    present: { state, label },
    future: [],
    limit: history.limit,
  };
}

/**
 * @description
 * Jump straight to a point of the timeline, undoing or redoing every step on the way.
 * The points are counted from 0 along the past, the present, then the future, so the present is at the length of the past.
 *
 * @param history - The history to move along
 * @param index - Where the point is on the timeline
 * @returns The history at that point, or the same history when it is already there or the timeline has no such point
 */
export function jumpTo<T>(history: IHistory<T>, index: number): IHistory<T> {
  const timeline = [...history.past, history.present, ...history.future];
  const present = timeline[index];

  if (isNil(present) || index === history.past.length) {
    return history;
  }

  return {
    ...history,
    past: timeline.slice(0, index),
    present,
    future: timeline.slice(index + 1),
  };
}
