import type { IPreviewNote } from "../core/types/preview.type.ts";
import type { IPreviewState } from "../core/types/state/preview-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * Check if two notes say the same of a preview
 *
 * @param first - A note
 * @param second - Another note, or nothing
 * @returns True if nothing tells the two apart, false otherwise
 */
function isSameNote(first: IPreviewNote, second: IPreviewNote | undefined): boolean {
  return first.model === second?.model && first.lack === second.lack && first.reasons.join("\n") === second.reasons.join("\n");
}

/**
 * @description
 * State management store for what the model previews of the document came to.
 * It starts with nothing known of any.
 */
export const usePreviewStore = create<IPreviewState>((set, get) => ({

  /**
   * @description
   * What there is to say of each preview, by the id of its TextDraw
   */
  notes: new Map(),

  /**
   * @description
   * Take what a preview came to. A note that says what is known already changes nothing,
   * so that a preview that is turned tells nobody anything with every picture.
   *
   * @param id - The id of its TextDraw
   * @param note - What there is to say of it
   */
  note(id: string, note: IPreviewNote): void {
    const { notes } = get();

    if (!isSameNote(note, notes.get(id))) {
      set({ notes: new Map(notes).set(id, note) });
    }
  },

  /**
   * @description
   * Let go of what is said of previews
   *
   * @param ids - The ids of their TextDraws
   */
  forget(ids: ReadonlyArray<string>): void {
    const { notes } = get();

    if (ids.some(id => notes.has(id))) {
      set({ notes: new Map(Array.from(notes).filter(([id]) => !ids.includes(id))) });
    }
  },
}));
