import type { THalf } from "../core/enums/half.enum.ts";
import type { IHalvesState } from "../core/types/state/halves-state.type.ts";

import { create } from "zustand";
import { EHalf } from "../core/enums/half.enum.ts";



/**
 * @description
 * State management store for what is so of the halves of the side panel in this window.
 * How the user shared the panel between them is in the settings.
 */
export const useHalvesStore = create<IHalvesState>((set, get) => ({

  /**
   * @description
   * How tall the side panel showed last, in CSS pixels, or 0 while it never did
   */
  height: 0,

  /**
   * @description
   * The half that collapses while there is no room for both
   */
  yielding: EHalf.LAYERS,

  /**
   * @description
   * How far down what the halves hold was scrolled as it was last taken away, in CSS pixels, by the name of what scrolls
   */
  tops: new Map(),

  /**
   * @description
   * Take note of how tall the side panel is
   *
   * @param height - Its height, in CSS pixels
   */
  measure(height: number): void {
    if (height !== get().height) {
      set({ height });
    }
  },

  /**
   * @description
   * Have a half be the one that gives way where there is no room for both
   *
   * @param half - The half
   */
  give(half: THalf): void {
    if (half !== get().yielding) {
      set({ yielding: half });
    }
  },

  /**
   * @description
   * Take note of how far down something in a half is scrolled as it is taken away with the half
   *
   * @param name - The name of what scrolls
   * @param top - How far down it is scrolled, in CSS pixels
   */
  leave(name: string, top: number): void {
    if (top !== (get().tops.get(name) ?? 0)) {
      set({ tops: new Map([...get().tops, [name, top]]) });
    }
  },
}));
