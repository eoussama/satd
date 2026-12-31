import type { IGrid, IRepeated } from "../core/types/repeat.type.ts";
import type { IRepeatState } from "../core/types/state/repeat-state.type.ts";

import { create } from "zustand";
import { NO_GRID } from "../core/consts/repeat.const.ts";



/**
 * @description
 * State management store for what repeats what is selected in a grid. It starts with nothing being repeated.
 */
export const useRepeatStore = create<IRepeatState>((set, get) => ({

  /**
   * @description
   * What is repeated, or null while nothing is
   */
  repeated: null,

  /**
   * @description
   * The numbers that are asked for
   */
  asked: NO_GRID,

  /**
   * @description
   * The numbers of the grid the document has
   */
  shown: NO_GRID,

  /**
   * @description
   * The numbers of the grid that was kept last in this window, or null when none was
   */
  used: null,

  /**
   * @description
   * Begin to repeat something, of which the document has no copy yet
   *
   * @param repeated - What is repeated
   * @param asked - The numbers to begin with
   */
  start(repeated: IRepeated, asked: IGrid): void {
    set({ repeated, asked, shown: NO_GRID });
  },

  /**
   * @description
   * Take other numbers that are asked for
   *
   * @param asked - The numbers
   */
  ask(asked: IGrid): void {
    set({ asked });
  },

  /**
   * @description
   * Take note that the document has the grid that is asked for
   */
  show(): void {
    set({ shown: get().asked });
  },

  /**
   * @description
   * End it
   *
   * @param isKept - Whether the grid the document has was kept, whose numbers the next one starts with then
   */
  end(isKept: boolean): void {
    const { shown, used } = get();

    set({ repeated: null, asked: NO_GRID, shown: NO_GRID, used: isKept ? shown : used });
  },
}));
