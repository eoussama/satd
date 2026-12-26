import type { TReach } from "../core/enums/reach.enum.ts";
import type { ILiveScript, IScriptNote } from "../core/types/script.type.ts";
import type { IScriptState } from "../core/types/state/script-state.type.ts";

import { create } from "zustand";
import { EReach } from "../core/enums/reach.enum.ts";
import { isSameNotes } from "../core/export/script.helper.ts";



/**
 * @description
 * State management store for the Pawn code the project is exported as.
 * It starts with none: nothing is written until the code shows somewhere.
 */
export const useScriptStore = create<IScriptState>((set, get) => ({

  /**
   * @description
   * What of the document is written
   */
  reach: EReach.ALL,

  /**
   * @description
   * The code as it was written last
   */
  script: null,

  /**
   * @description
   * What could not be written as the TextDraws have it
   */
  notes: [],

  /**
   * @description
   * Whether the code is behind the document
   */
  isBehind: false,

  /**
   * @description
   * Take what of the document is to be written
   *
   * @param reach - Every TextDraw, or the selected ones
   */
  setReach(reach: TReach): void {
    if (reach !== get().reach) {
      set({ reach });
    }
  },

  /**
   * @description
   * Take the code of the document as it is now
   *
   * @param script - The code, with what it was written from
   * @param notes - What could not be written as the TextDraws have it
   */
  take(script: ILiveScript, notes: ReadonlyArray<IScriptNote>): void {
    const known = get().notes;

    set({ script, notes: isSameNotes(known, notes) ? known : notes, isBehind: false });
  },

  /**
   * @description
   * Say whether the code is behind the document
   *
   * @param isBehind - Whether it is
   */
  wait(isBehind: boolean): void {
    if (isBehind !== get().isBehind) {
      set({ isBehind });
    }
  },

  /**
   * @description
   * Let go of the code
   */
  drop(): void {
    set({ script: null, notes: [], isBehind: false });
  },
}));
