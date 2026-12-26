import type { IAnnounceState } from "../core/types/state/announce-state.type.ts";

import { create } from "zustand";
import { ANNOUNCEMENTS_KEPT } from "../core/consts/announce.const.ts";



/**
 * @description
 * State management store for what a screen reader is told of what happens on the canvas and in the document,
 * where nothing that has the focus says it. It starts with nothing said.
 */
export const useAnnounceStore = create<IAnnounceState>((set, get) => ({

  /**
   * @description
   * What was said last, the newest at the end
   */
  said: [],

  /**
   * @description
   * Say something, once whoever is read to has heard what is being said
   *
   * @param message - What to say. Nothing is said of an empty one.
   */
  say(message: string): void {
    const { said } = get();

    if (message !== "") {
      set({ said: [...said, { id: (said.at(-1)?.id ?? 0) + 1, message }].slice(-ANNOUNCEMENTS_KEPT) });
    }
  },
}));
