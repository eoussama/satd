import type { IAnnounceState } from "../core/types/state/announce-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for what a screen reader is told of what happens on the canvas and in the document,
 * where nothing that has the focus says it. It starts with nothing said.
 */
export const useAnnounceStore = create<IAnnounceState>((set, get) => ({

  /**
   * @description
   * What was said last, empty until something is
   */
  message: "",

  /**
   * @description
   * How many things were said so far
   */
  count: 0,

  /**
   * @description
   * Say something, once whoever is read to has heard what is being said
   *
   * @param message - What to say. Nothing is said of an empty one.
   */
  say(message: string): void {
    if (message !== "") {
      set({ message, count: get().count + 1 });
    }
  },
}));
