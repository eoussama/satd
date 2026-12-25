import type { TNullable } from "@eoussama/core";

import type { ISheetDraft, ISheetReading, ISheetSaid } from "../core/types/sheet.type.ts";
import type { ISheetState } from "../core/types/state/sheet-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the text the document is written as.
 * It starts with a project that has none.
 */
export const useSheetStore = create<ISheetState>(set => ({

  /**
   * @description
   * The text the project was opened with
   */
  kept: null,

  /**
   * @description
   * What the text says and the document it says
   */
  said: null,

  /**
   * @description
   * What the text says as the user typed it last
   */
  typed: null,

  /**
   * @description
   * What the user typed that the document does not say yet
   */
  draft: null,

  /**
   * @description
   * What the user is to know of what was just written into the text
   */
  note: null,

  /**
   * @description
   * Begin with the text of a project that is opened
   *
   * @param kept - The text the project was kept with, or null
   */
  open(kept: TNullable<string>): void {
    set({ kept, said: null, typed: null, draft: null, note: null });
  },

  /**
   * @description
   * Take a text and the document it says
   *
   * @param said - What the text says, and the document
   * @param typed - What it says as the user typed it last, or null
   * @param note - What the user is to know of what was written into it, nothing unless given
   */
  take(said: ISheetSaid, typed: TNullable<ISheetReading>, note: TNullable<string> = null): void {
    set({ said, typed, draft: null, note });
  },

  /**
   * @description
   * Keep what the user typed for when the document can take it
   *
   * @param draft - What was typed
   */
  hold(draft: ISheetDraft): void {
    set({ draft });
  },
}));
