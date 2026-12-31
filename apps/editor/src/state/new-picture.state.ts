import type { INewPictureState } from "../core/types/state/new-picture-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the user's own picture that new projects are laid over.
 * It starts with none changed.
 */
export const useNewPictureStore = create<INewPictureState>((set, get) => ({

  /**
   * @description
   * How many times it was changed since the window opened
   */
  turn: 0,

  /**
   * @description
   * Take note that the browser keeps another one, or none
   */
  change(): void {
    set({ turn: get().turn + 1 });
  },
}));
