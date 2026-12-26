import type { TLook } from "../core/enums/look.enum.ts";
import type { ILookState } from "../core/types/state/look-state.type.ts";

import { create } from "zustand";
import { ELook } from "../core/enums/look.enum.ts";



/**
 * @description
 * State management store for the look of the editor.
 * It starts with the look the page has as the editor loads, which is the dark one where the page says nothing of it.
 */
export const useLookStore = create<ILookState>((set, get) => ({

  /**
   * @description
   * The look the page has now
   */
  look: document.documentElement.dataset.look === ELook.LIGHT ? ELook.LIGHT : ELook.DARK,

  /**
   * @description
   * Take the look the page was given. The one it had tells no listener.
   *
   * @param look - The look
   */
  take(look: TLook): void {
    if (look !== get().look) {
      set({ look });
    }
  },
}));
