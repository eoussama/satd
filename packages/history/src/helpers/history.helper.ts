import type { TNullable } from "@eoussama/core";

import type { IHistory, IRecordOptions } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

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
    limit: limit > 0 ? Math.floor(limit) : 0,
    mergeKey: null,
    gesture: null,
  };
}

/**
 * @description
 * Record a new state as a step after the present.
 * The steps that were undone are forgotten, and the oldest step is dropped when the history would hold more than its limit.
 * A state recorded under the merge key of the change right before it adds no step: it takes the place of the present,
 * and the step that led there is called what the later change is called.
 * A state recorded in the middle of a gesture ends the gesture, and is a step after the step of the gesture.
 * Recording the state the history is already at changes nothing.
 *
 * @param history - The history to record in
 * @param state - The new state
 * @param options - What the step is called, and the key that makes it one step with the changes around it
 * @returns The history at the new state, or the same history when the state is the present one
 */
export function record<T>(history: IHistory<T>, state: T, options: IRecordOptions = {}): IHistory<T> {
  const { label = null, mergeKey = null } = options;

  if (Object.is(state, history.present.state)) {
    return history;
  }

  if (isDefined(mergeKey) && mergeKey === history.mergeKey) {
    return { ...history, present: { state, label } };
  }

  const past = [...history.past, history.present];

  return {
    past: past.slice(Math.max(0, past.length - history.limit)),
    present: { state, label },
    future: [],
    limit: history.limit,
    mergeKey,
    gesture: null,
  };
}

/**
 * @description
 * Jump straight to a point of the timeline, undoing or redoing every step on the way.
 * The points are counted from 0 along the past, the present, then the future, so the present is at the length of the past.
 * A jump ends a run of merged changes, and a gesture that is open, whose step stays on the timeline as far as it got.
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
    mergeKey: null,
    gesture: null,
  };
}

/**
 * @description
 * Undo the last step: go back to the point before the present, and keep the present to redo.
 * In the middle of a gesture that has changed something, the last step is the step of the gesture.
 *
 * @param history - The history to undo in
 * @returns The history one step back, or the same history when there is nothing to undo
 */
export function undo<T>(history: IHistory<T>): IHistory<T> {
  return jumpTo(history, history.past.length - 1);
}

/**
 * @description
 * Redo the step that was undone last: go forward to the point after the present, and keep the present to undo.
 * In the middle of a gesture that has changed something, there is nothing to redo.
 *
 * @param history - The history to redo in
 * @returns The history one step forward, or the same history when there is nothing to redo
 */
export function redo<T>(history: IHistory<T>): IHistory<T> {
  return jumpTo(history, history.past.length + 1);
}

/**
 * @description
 * Check if a history has a step to undo
 *
 * @param history - The history to check
 * @returns True if a point comes before the present, false otherwise
 */
export function canUndo(history: IHistory<unknown>): boolean {
  return history.past.length > 0;
}

/**
 * @description
 * Check if a history has a step to redo
 *
 * @param history - The history to check
 * @returns True if a point comes after the present, false otherwise
 */
export function canRedo(history: IHistory<unknown>): boolean {
  return history.future.length > 0;
}

/**
 * @description
 * Tell what the step an undo would take back is called, to show as "Undo Move"
 *
 * @param history - The history to read
 * @returns The label of the step, or null when it has none or there is nothing to undo
 */
export function undoLabel(history: IHistory<unknown>): TNullable<string> {
  return canUndo(history) ? history.present.label : null;
}

/**
 * @description
 * Tell what the step a redo would bring back is called, to show as "Redo Move"
 *
 * @param history - The history to read
 * @returns The label of the step, or null when it has none or there is nothing to redo
 */
export function redoLabel(history: IHistory<unknown>): TNullable<string> {
  return history.future[0]?.label ?? null;
}

/**
 * @description
 * Forget every step of a history, and keep its present and its limit.
 * Clearing ends a run of merged changes, and a gesture that is open, at the state it got to.
 *
 * @param history - The history to clear
 * @returns The history with nothing to undo or redo, or the same history when it already has nothing
 */
export function clearHistory<T>(history: IHistory<T>): IHistory<T> {
  if (!canUndo(history) && !canRedo(history)) {
    return history;
  }

  return { ...history, past: [], future: [], mergeKey: null, gesture: null };
}
