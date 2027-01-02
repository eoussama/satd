import type { IHelpRecord } from "../core/types/help.type.ts";
import type { IHelpState } from "../core/types/state/help-state.type.ts";

import { create } from "zustand";
import { readHelp, writeHelp } from "../core/help/storage.helper.ts";
import { keepFitted } from "../core/view/fitted.helper.ts";



/**
 * @description
 * State management store for the help: whether its panel is open, what is read in it, and how far somebody is in its tutorials, all of which the browser keeps.
 */
export const useHelpStore = create<IHelpState>((set, get) => {
  /**
   * @description
   * Change what the browser keeps, and have it do so
   *
   * @param change - What is different
   */
  const keep = (change: Partial<IHelpRecord>): void => {
    set(change);
    writeHelp(get());
  };

  return {
    ...readHelp(),

    /**
     * @description
     * What is searched for in it
     */
    query: "",

    /**
     * @description
     * Whether the panel was asked for and is to have the focus
     */
    isAsked: false,

    /**
     * @description
     * What is pointed at in the editor
     */
    pointed: null,

    /**
     * @description
     * Open the panel, on what was read last unless told otherwise
     *
     * @param entry - The id of what to read, or null for the lists
     */
    open(entry = get().entry): void {
      if (!get().isOpen) {
        keepFitted();
      }

      set({ query: "", isAsked: true });
      keep({ isOpen: true, entry });
    },

    /**
     * @description
     * Close the panel
     */
    close(): void {
      keepFitted();
      set({ pointed: null });
      keep({ isOpen: false });
    },

    /**
     * @description
     * Read something else
     *
     * @param entry - Its id, or null for the lists
     */
    read(entry): void {
      set({ query: "", pointed: null, isAsked: true });
      keep({ entry });
    },

    /**
     * @description
     * Take note that the panel has the focus
     */
    settle(): void {
      set({ isAsked: false });
    },

    /**
     * @description
     * Search the help
     *
     * @param query - What for
     */
    search(query): void {
      set({ query });
    },

    /**
     * @description
     * Go to a step of a tutorial, which begins it
     *
     * @param id - The id of the tutorial
     * @param step - The step, counted from 0
     */
    goTo(id, step): void {
      set({ pointed: null });
      keep({ steps: { ...get().steps, [id]: step } });
    },

    /**
     * @description
     * Take note that somebody went through a tutorial, and go back to the lists. It begins at its first step again.
     *
     * @param id - The id of the tutorial
     */
    finish(id): void {
      const { done, steps: { [id]: _, ...steps } } = get();

      set({ pointed: null, isAsked: true });
      keep({ entry: null, steps, done: [...new Set([...done, id])] });
    },

    /**
     * @description
     * Point at something in the editor
     *
     * @param target - Where it is, or null to point at nothing anymore
     */
    point(target): void {
      set({ pointed: target === null ? null : { ...target } });
    },
  };
});
