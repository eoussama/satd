import type { TNullable } from "@eoussama/core";

import type { ITypingHint, ITypingState } from "../core/types/state/typing-state.type.ts";
import type { ITyped } from "../core/types/typing.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the text that is typed right on the canvas. It starts with none.
 * It changes with every letter and with the caret, so what reads it is drawn straight from it, and no component goes by what is typed.
 */
export const useTypingStore = create<ITypingState>((set, get) => ({

  /**
   * @description
   * The text that is typed, or null while none is
   */
  typed: null,

  /**
   * @description
   * Take what is typed now, or that nothing is anymore
   *
   * @param typed - The text, or null
   */
  show(typed: TNullable<ITyped>): void {
    if (typed !== get().typed) {
      set({ typed });
    }
  },

  /**
   * @description
   * What the status bar says of it, or null while nothing is typed
   */
  hint: null,

  /**
   * @description
   * Take what the status bar says
   *
   * @param hint - What it says, or null for nothing
   */
  tell(hint: TNullable<ITypingHint>): void {
    const { hint: said } = get();

    if (hint?.first !== said?.first || hint?.more !== said?.more) {
      set({ hint });
    }
  },
}));
