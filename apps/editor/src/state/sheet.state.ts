import type { TNullable } from "@eoussama/core";

import type { ISheetCaret, ISheetDraft, ISheetReading, ISheetSaid } from "../core/types/sheet.type.ts";
import type { ISheetState } from "../core/types/state/sheet-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the text the document is written as.
 * It starts with a project that has none.
 */
export const useSheetStore = create<ISheetState>((set, get) => ({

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
   * Where the caret was when the field of the text went away last
   */
  caret: null,

  /**
   * @description
   * What was typed for the field of the text that is to take the keys, or null when they stay where they are
   */
  asked: null,

  /**
   * @description
   * How many characters of that stand behind the caret
   */
  behind: 0,

  /**
   * @description
   * Whether the keys went elsewhere after that was typed
   */
  isLeft: false,

  /**
   * @description
   * Begin with the text of a project that is opened
   *
   * @param kept - The text the project was kept with, or null
   */
  open(kept: TNullable<string>): void {
    set({ kept, said: null, typed: null, draft: null, note: null, caret: null, asked: null, behind: 0, isLeft: false });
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

  /**
   * @description
   * Take where the caret was as the field of the text goes away
   *
   * @param caret - The place, and the text it was in
   */
  leave(caret: ISheetCaret): void {
    set({ caret });
  },

  /**
   * @description
   * Have the field of the text take the keys as soon as it is there
   *
   * @param typed - All that was typed for it while it was on its way, what was typed before that unless given
   * @param behind - How many characters of that stand behind the caret, none unless given
   */
  ask(typed: string = get().asked ?? "", behind: number = 0): void {
    set({ asked: typed, behind, isLeft: false });
  },

  /**
   * @description
   * Take note that the keys went elsewhere before the field of the text was there. Where nothing was typed for it, it is asked for nothing anymore.
   */
  letGo(): void {
    if (get().asked === "") {
      get().answer();
    }
    else {
      set({ isLeft: true });
    }
  },

  /**
   * @description
   * Take note that the field of the text is there, and has what was typed for it
   */
  answer(): void {
    set({ asked: null, behind: 0, isLeft: false });
  },
}));
