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
   * The link it came by
   */
  address: null,

  /**
   * @description
   * Keep a screen until its password is typed
   *
   * @param locked - The screen
   * @param address - The link it came by
   */
  hold(locked, address): void {
    set({ locked, address: address ?? null });
  },
}));
