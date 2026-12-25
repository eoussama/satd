import type { IModelState } from "../core/types/state/model-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for what the user's game calls its models.
 * It starts with no name known.
 */
export const useModelStore = create<IModelState>(set => ({

  /**
   * @description
   * What the definition files of the game call each model, by its number
   */
  names: new Map(),

  /**
   * @description
   * Take what the game calls its models from now on
   *
   * @param names - The name of each model, by its number
   */
  take(names: ReadonlyMap<number, string>): void {
    set({ names });
  },
}));
