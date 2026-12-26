import type { TNullable } from "@eoussama/core";

import type { IMovedGuide } from "../core/types/guide.type.ts";
import type { IDocumentState } from "../core/types/state/document-state.type.ts";
import type { IGuideState } from "../core/types/state/guide-state.type.ts";

import { create } from "zustand";
import { findGuide } from "../core/guide/guide.helper.ts";
import { getGuides } from "../core/guide/keep.helper.ts";
import { useDocumentStore } from "./document.state.ts";
import { useViewStore } from "./view.state.ts";



/**
 * @description
 * State management store for the guides on the canvas: which one is selected, which the pointer is over, and the one that is being moved.
 * It starts with none of them.
 */
export const useGuideStore = create<IGuideState>((set, get) => ({

  /**
   * @description
   * The id of the guide that is selected, or null while none is
   */
  selected: null,

  /**
   * @description
   * The id of the guide a press would take where the pointer is, or null when it would take none
   */
  hovered: null,

  /**
   * @description
   * The guide that shows somewhere else than the document has it, or null when there is none
   */
  moved: null,

  /**
   * @description
   * Select a guide, in place of whatever was selected, or no guide
   *
   * @param id - The id of the guide, or null for none
   */
  select(id: TNullable<string>): void {
    if (id !== get().selected) {
      set({ selected: id });
    }

    if (id !== null) {
      useDocumentStore.getState().select([]);
    }
  },

  /**
   * @description
   * Take the guide a press would take where the pointer is
   *
   * @param id - The id of the guide, or null when it would take none
   */
  hover(id: TNullable<string>): void {
    if (id !== get().hovered) {
      set({ hovered: id });
    }
  },

  /**
   * @description
   * Take where a guide shows that is being moved, or that none is anymore
   *
   * @param moved - The guide, or null once it is over
   */
  show(moved: TNullable<IMovedGuide>): void {
    if (moved !== get().moved) {
      set({ moved });
    }
  },
}));

/**
 * @description
 * Tell which guide a step changed, as it is made, taken back or done again: the one that is there after it and was not there like that before
 *
 * @param state - The document after the step
 * @param previous - The document before it
 * @returns The id of the guide, or null when the step left none or several, and when it was no step, as when another project is opened
 */
function findChanged(state: IDocumentState, previous: IDocumentState): TNullable<string> {
  const { past, present, future } = state.history;
  const before = previous.history.present.state;
  const isStep = past.at(-1)?.state === before || future[0]?.state === before;
  const known = new Set(getGuides(before));
  const changed = isStep ? getGuides(present.state).filter(guide => !known.has(guide)) : [];

  return changed.length === 1 ? changed[0]!.id : null;
}

// What is selected follows the document. A guide gives way to the TextDraws that are selected after it, and is let go of with the document that had it.
// What a step changed is what is selected as it is made, taken back or done again, as it is with TextDraws.
useDocumentStore.subscribe((state, previous) => {
  const { selected, select } = useGuideStore.getState();

  if (state.selection.length > 0) {
    select(null);
  }
  else if (getGuides(state.history.present.state) !== getGuides(previous.history.present.state)) {
    select(findChanged(state, previous) ?? findGuide(getGuides(state.history.present.state), selected)?.id ?? null);
  }
});

// A guide nobody sees is not one to act on.
useViewStore.subscribe(({ options }) => {
  if (!options.guides) {
    useGuideStore.getState().select(null);
    useGuideStore.getState().hover(null);
  }
});
