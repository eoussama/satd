import type { IFontData } from "@satd/fonts";

import type { IGameState } from "../core/types/state/game-state.type.ts";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { create } from "zustand";



/**
 * @description
 * State management store for what the editor knows of the user's game.
 * It starts knowing nothing of it, with the widths that stand in for the game's.
 */
export const useGameStore = create<IGameState>((set, get) => ({

  /**
   * @description
   * The widths of the glyphs text is laid out with
   */
  data: APPROXIMATE_FONT_DATA,

  /**
   * @description
   * Take the widths of the glyphs text is laid out with from now on
   *
   * @param data - The widths, as a fonts.dat gives them
   */
  setData(data: IFontData): void {
    if (data !== get().data) {
      set({ data });
    }
  },
}));
