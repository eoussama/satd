import type { TNullable } from "@eoussama/core";

import type { IHoverState } from "../core/types/state/hover-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the TextDraw or the group the pointer is over, on the canvas or in the list of layers.
 * It starts with the pointer over none.
 */
export const useHoverStore = create<IHoverState>((set, get) => ({

  /**
   * @description
   * The id of the TextDraw the pointer is over, or null while it is over none
   */
  id: null,

  /**
   * @description
   * The id of the group the pointer is over as one, or null while it is over none
   */
  group: null,

  /**
   * @description
   * Take what the pointer is over
   *
   * @param id - The id of the TextDraw, or null when the pointer is over none
   * @param group - The id of the group in place of a TextDraw, none unless given
   */
  hover(id: TNullable<string>, group: TNullable<string> = null): void {
    if (id !== get().id || group !== get().group) {
      set({ id, group });
    }
  },
}));
