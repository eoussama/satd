import type { TNullable } from "@eoussama/core";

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
   * What was done just now and is still to be told
   */
  done: null,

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

  /**
   * @description
   * Have it told what was done, once it is seen what came of it, by what watches the changes (core/announce/watch.helper.ts)
   *
   * @param words - What was done, in a few words
   */
  finish(words: string): void {
    set({ done: words });
  },

  /**
   * @description
   * Take what was done to tell it
   *
   * @returns The words, or null when nothing is still to be told
   */
  takeDone(): TNullable<string> {
    const { done } = get();

    if (done !== null) {
      set({ done: null });
    }

    return done;
  },
}));
