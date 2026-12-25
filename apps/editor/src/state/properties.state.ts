import type { IPropertiesState } from "../core/types/state/properties-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the properties panel.
 * It starts with nothing asked of it.
 */
export const usePropertiesStore = create<IPropertiesState>(set => ({

  /**
   * @description
   * Whether the field of the text was asked to take the caret, and has not yet
   */
  typing: false,

  /**
   * @description
   * Ask the field of the text to take the caret
   */
  askText(): void {
    set({ typing: true });
  },

  /**
   * @description
   * Take note that the field has the caret
   */
  answer(): void {
    set({ typing: false });
  },
}));
