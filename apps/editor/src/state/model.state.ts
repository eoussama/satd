import type { TFindModel } from "../core/types/model.type.ts";
import type { IModelState } from "../core/types/state/model-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for what models are called: by people, and by the user's game.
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
   * What finds a model in the catalog of those people have a name for
   */
  find: null,

  /**
   * @description
   * Take what the game calls its models from now on
   *
   * @param names - The name of each model, by its number
   */
  take(names: ReadonlyMap<number, string>): void {
    set({ names });
  },

  /**
   * @description
   * Take the catalog of the models people have a name for, once it is loaded
   *
   * @param find - What finds a model in it
   */
  know(find: TFindModel): void {
    set({ find });
  },
}));
