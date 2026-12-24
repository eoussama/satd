import type { IHistory } from "../types/index.ts";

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
