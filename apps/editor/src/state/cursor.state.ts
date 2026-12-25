import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { ICursorState } from "../core/types/state/cursor-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for where the pointer is over the stage.
 * It starts with the pointer nowhere over it.
 */
export const useCursorStore = create<ICursorState>((set, get) => ({

  /**
   * @description
   * Where the pointer is over the stage, in CSS pixels from the stage's top left corner, or null while it is not over it
   */
  position: null,

  /**
   * @description
   * Take where the pointer is
   *
   * @param position - Where the pointer is over the stage, or null when it has left it
   */
  move(position: TNullable<IPoint>): void {
    const previous = get().position;

    if (position?.x !== previous?.x || position?.y !== previous?.y) {
      set({ position });
    }
  },
}));
