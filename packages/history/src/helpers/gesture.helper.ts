import type { TNullable } from "@eoussama/core";

import type { IHistory } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { record } from "./history.helper.ts";



/**
 * @description
 * Begin a gesture: a change made little by little, such as a drag, that one undo is to take back.
 * Nothing is recorded yet: the first change of the gesture adds its step, and the later ones go into that step.
 * In the middle of a gesture everything else works as it does anywhere, on the timeline as it stands,
 * and whatever changes the history ends the gesture, keeping its step as far as it got.
 * An undo goes back to where the gesture began, and a redo then brings back how far it had got.
 * A recorded state is a step of its own after the step of the gesture, and never merges into it.
 * A redo finds nothing to redo once the gesture has changed something, and leaves it open.
 * Beginning a gesture in the middle of one changes nothing: the open one goes on, under its own label.
 *
 * @param history - The history to begin the gesture in
 * @param label - What the step the gesture makes is called
 * @returns The history with the gesture open, or the same history when one already is
 */
export function beginGesture<T>(history: IHistory<T>, label: TNullable<string> = null): IHistory<T> {
  if (isDefined(history.gesture)) {
    return history;
  }

  return { ...history, mergeKey: null, gesture: { origin: history, label } };
}

/**
 * @description
 * Move an open gesture to a new state, without adding a step for it.
 * Only the first change adds a step, the one step of the gesture, as recording the state would:
 * what was undone is forgotten, and the oldest step is dropped beyond the limit.
 * The step goes away again for as long as the gesture is back at the very state it began at,
 * and what adding it made the history forget is back with it.
 *
 * @param history - The history the gesture is open in
 * @param state - The state the gesture is at
 * @returns The history at the new state, or the same history when no gesture is open or the state is the present one
 */
export function updateGesture<T>(history: IHistory<T>, state: T): IHistory<T> {
  const { gesture } = history;

  if (isNil(gesture) || Object.is(state, history.present.state)) {
    return history;
  }

  const { origin, label } = gesture;

  if (history.present === origin.present || Object.is(state, origin.present.state)) {
    return { ...record(origin, state, { label }), mergeKey: null, gesture };
  }

  return { ...history, present: { state, label } };
}

/**
 * @description
 * End a gesture and keep what it changed, as a single step.
 * A gesture that ends where it began is no step at all: what comes back is the history it began in,
 * with whatever could be redone then still there to redo.
 *
 * @param history - The history the gesture is open in
 * @param isEqual - Tells if the state the gesture ends at is the one it began at, which by default it is only when both are the very same value
 * @returns The history with the gesture closed, or the same history when no gesture is open
 */
export function commitGesture<T>(history: IHistory<T>, isEqual: (before: T, after: T) => boolean = Object.is): IHistory<T> {
  const { gesture } = history;

  if (isNil(gesture)) {
    return history;
  }

  return isEqual(gesture.origin.present.state, history.present.state) ? gesture.origin : { ...history, gesture: null };
}

/**
 * @description
 * End a gesture and take back what it changed.
 * What comes back is the very history the gesture began in, so nothing shows that there was a gesture.
 *
 * @param history - The history the gesture is open in
 * @returns The history the gesture began in, or the same history when no gesture is open
 */
export function cancelGesture<T>(history: IHistory<T>): IHistory<T> {
  return history.gesture?.origin ?? history;
}
