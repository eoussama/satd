import type { ILinkState } from "../core/types/state/link-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the links that are opened
 */
export const useLinkStore = create<ILinkState>(set => ({

  /**
   * @description
   * The screen that waits for its password
   */
  locked: null,

  /**
   * @description
   * Keep a screen until its password is typed
   *
   * @param locked - The screen
   */
  hold(locked): void {
    set({ locked });
  },
}));
